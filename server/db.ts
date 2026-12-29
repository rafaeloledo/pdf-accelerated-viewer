import { Database } from "bun:sqlite";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";

export interface PublicUser {
  id: number;
  username: string;
  displayName: string;
  role: "admin" | "user";
  createdAt: number;
}

export interface AccessMessage {
  id: number;
  senderName: string;
  desiredUsername: string;
  message: string;
  clientIp: string;
  userAgent: string;
  status: "pending" | "read" | "resolved";
  createdAt: number;
}

interface AccessMessageRow {
  id: number;
  sender_name: string;
  desired_username: string;
  message: string;
  client_ip: string;
  user_agent: string;
  status: string;
  created_at: number;
}

export function sanitizePlainText(raw: unknown, maxLen: number, allowNewlines = false): string {
  if (typeof raw !== "string") return "";
  let s = raw
    // Remove ANSI escape sequences
    .replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, "")
    // Remove bidi override / invisible format characters
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "")
    // Remove ASCII control characters (optionally preserve \n)
    .replace(allowNewlines ? /[\x00-\x09\x0B-\x1F\x7F]/g : /[\x00-\x1F\x7F]/g, " ")
    // Neutralize HTML/script delimiters so text is strictly plain text
    .replace(/[<>`]/g, "");
  if (allowNewlines) {
    s = s.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
  } else {
    s = s.replace(/\s+/g, " ");
  }
  return s.trim().slice(0, maxLen);
}

export function sanitizeUsernameOptional(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 32);
}

interface UserRow {
  id: number;
  username: string;
  display_name: string;
  password_hash: string;
  role: string;
  created_at: number;
}

interface SessionUserRow extends UserRow {
  token: string;
  expires_at: number;
}

export const SESSION_COOKIE_NAME = "pdfv_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export class AppDatabase {
  public readonly db: Database;
  public readonly filePath: string;

  constructor(stateDir: string, dbFileName = "pdf-viewer.sqlite") {
    mkdirSync(stateDir, { recursive: true });
    this.filePath = path.join(stateDir, dbFileName);
    this.db = new Database(this.filePath, { create: true });
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec("PRAGMA busy_timeout = 5000;");
    this.initSchema();
    this.cleanupExpiredSessions();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL COLLATE NOCASE,
        display_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        user_agent TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

      CREATE TABLE IF NOT EXISTS user_state (
        user_id INTEGER PRIMARY KEY,
        state_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS user_drawings (
        user_id INTEGER NOT NULL,
        doc_key TEXT NOT NULL,
        strokes_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, doc_key),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS user_answers (
        user_id INTEGER NOT NULL,
        doc_key TEXT NOT NULL,
        sheet_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, doc_key),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS access_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender_name TEXT NOT NULL,
        desired_username TEXT NOT NULL DEFAULT '',
        message TEXT NOT NULL,
        client_ip TEXT NOT NULL DEFAULT '',
        user_agent TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending',
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_access_messages_status ON access_messages(status, created_at DESC);
    `);
  }

  private toPublicUser(row: UserRow): PublicUser {
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      role: row.role === "admin" ? "admin" : "user",
      createdAt: row.created_at,
    };
  }

  countUsers(): number {
    const row = this.db.query("SELECT COUNT(*) AS cnt FROM users").get() as { cnt: number } | null;
    return row ? Number(row.cnt) : 0;
  }

  getMeta(key: string): string | null {
    const row = this.db.query("SELECT value FROM app_meta WHERE key = ?").get(key) as { value: string } | null;
    return row ? row.value : null;
  }

  setMeta(key: string, value: string) {
    this.db
      .query("INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
      .run(key, value);
  }

  getUnsyncedDocs(): string[] {
    const raw = this.getMeta("unsynced_docs");
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  }

  setUnsyncedDocs(docs: string[]) {
    const unique = [...new Set(docs.filter((x) => typeof x === "string" && x.length > 0))];
    this.setMeta("unsynced_docs", JSON.stringify(unique));
  }

  getUserByUsername(username: string): UserRow | null {
    return (
      (this.db.query("SELECT * FROM users WHERE username = ?").get(username.trim()) as UserRow | null) ?? null
    );
  }

  getUserById(userId: number): PublicUser | null {
    const row = this.db.query("SELECT * FROM users WHERE id = ?").get(userId) as UserRow | null;
    return row ? this.toPublicUser(row) : null;
  }

  listUsers(): PublicUser[] {
    const rows = this.db.query("SELECT * FROM users ORDER BY id ASC").all() as UserRow[];
    return rows.map((r) => this.toPublicUser(r));
  }

  async registerUser(
    usernameRaw: string,
    password: string,
    displayNameRaw?: string,
    forceAdmin = false,
  ): Promise<{ user: PublicUser; isFirstUser: boolean }> {
    const username = usernameRaw.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      throw new Error("Usuário deve ter de 3 a 32 caracteres (letras, números, ponto, hífen ou underscore).");
    }
    if (typeof password !== "string" || password.length < 4 || password.length > 128) {
      throw new Error("A senha deve ter entre 4 e 128 caracteres.");
    }
    if (this.getUserByUsername(username)) {
      throw new Error("Este nome de usuário já está em uso.");
    }
    const displayName = sanitizePlainText(displayNameRaw, 60) || username;
    const passwordHash = await Bun.password.hash(password);
    const now = Date.now();
    const isFirstUser = this.countUsers() === 0;
    const role: "admin" | "user" = isFirstUser || forceAdmin ? "admin" : "user";

    const res = this.db
      .query(
        "INSERT INTO users (username, display_name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run(username, displayName, passwordHash, role, now);

    const userId = Number(res.lastInsertRowid);
    return {
      user: {
        id: userId,
        username,
        displayName,
        role,
        createdAt: now,
      },
      isFirstUser,
    };
  }

  async updateUserPassword(usernameRaw: string, newPassword: string, keepToken?: string): Promise<boolean> {
    if (typeof newPassword !== "string" || newPassword.length < 4 || newPassword.length > 128) {
      throw new Error("A nova senha deve ter entre 4 e 128 caracteres.");
    }
    const user = this.getUserByUsername(usernameRaw.trim().toLowerCase());
    if (!user) return false;
    const passwordHash = await Bun.password.hash(newPassword);
    this.db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(passwordHash, user.id);
    if (keepToken) {
      this.db.query("DELETE FROM sessions WHERE user_id = ? AND token != ?").run(user.id, keepToken);
    } else {
      this.db.query("DELETE FROM sessions WHERE user_id = ?").run(user.id);
    }
    return true;
  }

  deleteUser(usernameRaw: string): boolean {
    const user = this.getUserByUsername(usernameRaw.trim().toLowerCase());
    if (!user) return false;
    this.db.query("DELETE FROM users WHERE id = ?").run(user.id);
    return true;
  }

  // --- Internal sanitized access-request messages ---
  private toAccessMessage(row: AccessMessageRow): AccessMessage {
    const status =
      row.status === "read" || row.status === "resolved" ? row.status : "pending";
    return {
      id: row.id,
      senderName: row.sender_name,
      desiredUsername: row.desired_username,
      message: row.message,
      clientIp: row.client_ip,
      userAgent: row.user_agent,
      status,
      createdAt: row.created_at,
    };
  }

  countPendingMessages(): number {
    const row = this.db
      .query("SELECT COUNT(*) AS cnt FROM access_messages WHERE status = 'pending'")
      .get() as { cnt: number } | null;
    return row ? Number(row.cnt) : 0;
  }

  createAccessMessage(input: {
    senderName: string;
    desiredUsername?: string;
    message: string;
    clientIp?: string;
    userAgent?: string;
  }): AccessMessage {
    const senderName = sanitizePlainText(input.senderName, 60, false);
    const desiredUsername = sanitizeUsernameOptional(input.desiredUsername);
    const message = sanitizePlainText(input.message, 500, true);
    const clientIp = sanitizePlainText(input.clientIp, 64, false);
    const userAgent = sanitizePlainText(input.userAgent, 160, false);

    if (senderName.length < 2) {
      throw new Error("Informe seu nome (mínimo 2 caracteres).");
    }
    if (message.length < 5) {
      throw new Error("Escreva uma mensagem (mínimo 5 caracteres).");
    }

    const now = Date.now();
    const res = this.db
      .query(
        `INSERT INTO access_messages (sender_name, desired_username, message, client_ip, user_agent, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
      )
      .run(senderName, desiredUsername, message, clientIp, userAgent, now);

    return {
      id: Number(res.lastInsertRowid),
      senderName,
      desiredUsername,
      message,
      clientIp,
      userAgent,
      status: "pending",
      createdAt: now,
    };
  }

  listAccessMessages(limit = 100): AccessMessage[] {
    const safeLimit = Math.max(1, Math.min(200, Math.round(limit)));
    const rows = this.db
      .query("SELECT * FROM access_messages ORDER BY created_at DESC, id DESC LIMIT ?")
      .all(safeLimit) as AccessMessageRow[];
    return rows.map((r) => this.toAccessMessage(r));
  }

  updateAccessMessageStatus(id: number, status: "pending" | "read" | "resolved"): boolean {
    if (!Number.isInteger(id) || id <= 0) return false;
    const res = this.db.query("UPDATE access_messages SET status = ? WHERE id = ?").run(status, id);
    return res.changes > 0;
  }

  deleteAccessMessage(id: number): boolean {
    if (!Number.isInteger(id) || id <= 0) return false;
    const res = this.db.query("DELETE FROM access_messages WHERE id = ?").run(id);
    return res.changes > 0;
  }

  async authenticateUser(usernameRaw: string, password: string): Promise<PublicUser | null> {
    const username = usernameRaw.trim().toLowerCase();
    if (!username || !password) return null;
    const row = this.getUserByUsername(username);
    if (!row) return null;
    const valid = await Bun.password.verify(password, row.password_hash);
    if (!valid) return null;
    return this.toPublicUser(row);
  }

  createSession(userId: number, userAgent = ""): { token: string; expiresAt: number } {
    const token = randomBytes(32).toString("base64url");
    const now = Date.now();
    const expiresAt = now + SESSION_TTL_MS;
    this.db
      .query("INSERT INTO sessions (token, user_id, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?)")
      .run(token, userId, now, expiresAt, userAgent.slice(0, 240));
    return { token, expiresAt };
  }

  getSessionUser(token: string): PublicUser | null {
    if (!token || token.length < 16) return null;
    const row = this.db
      .query(
        `SELECT u.*, s.token, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?`,
      )
      .get(token) as SessionUserRow | null;
    if (!row) return null;
    if (row.expires_at <= Date.now()) {
      this.deleteSession(token);
      return null;
    }
    return this.toPublicUser(row);
  }

  deleteSession(token: string) {
    if (!token) return;
    this.db.query("DELETE FROM sessions WHERE token = ?").run(token);
  }

  cleanupExpiredSessions() {
    this.db.query("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
  }

  // --- Per-user interface state ---
  getUserState(userId: number): Record<string, unknown> | null {
    const row = this.db
      .query("SELECT state_json FROM user_state WHERE user_id = ?")
      .get(userId) as { state_json: string } | null;
    if (!row) return null;
    try {
      const parsed = JSON.parse(row.state_json);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }

  saveUserState(userId: number, state: Record<string, unknown>, updatedAt = Date.now()) {
    this.db
      .query(
        `INSERT INTO user_state (user_id, state_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           state_json = excluded.state_json,
           updated_at = excluded.updated_at`,
      )
      .run(userId, JSON.stringify(state), updatedAt);
  }

  removeDocFromAllUserStates(docUrl: string): number[] {
    const rows = this.db.query("SELECT user_id, state_json FROM user_state").all() as Array<{
      user_id: number;
      state_json: string;
    }>;
    const affected: number[] = [];
    const now = Date.now();
    for (const r of rows) {
      try {
        const st = JSON.parse(r.state_json) as Record<string, unknown>;
        let changed = false;
        if (st.pages && typeof st.pages === "object" && !Array.isArray(st.pages) && docUrl in (st.pages as Record<string, unknown>)) {
          delete (st.pages as Record<string, unknown>)[docUrl];
          changed = true;
        }
        if (st.primaryDoc && typeof st.primaryDoc === "object" && (st.primaryDoc as Record<string, unknown>).url === docUrl) {
          st.primaryDoc = null;
          changed = true;
        }
        if (st.secondaryDoc && typeof st.secondaryDoc === "object" && (st.secondaryDoc as Record<string, unknown>).url === docUrl) {
          st.secondaryDoc = null;
          changed = true;
        }
        if (changed) {
          st.updatedAt = now;
          this.saveUserState(r.user_id, st, now);
          affected.push(r.user_id);
        }
      } catch {}
    }
    return affected;
  }

  // --- Per-user drawings ---
  getUserDrawings(userId: number, docKey: string): unknown[] {
    const row = this.db
      .query("SELECT strokes_json FROM user_drawings WHERE user_id = ? AND doc_key = ?")
      .get(userId, docKey) as { strokes_json: string } | null;
    if (!row) return [];
    try {
      const parsed = JSON.parse(row.strokes_json);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveUserDrawings(userId: number, docKey: string, strokes: unknown[]) {
    if (strokes.length === 0) {
      this.db.query("DELETE FROM user_drawings WHERE user_id = ? AND doc_key = ?").run(userId, docKey);
      return;
    }
    this.db
      .query(
        `INSERT INTO user_drawings (user_id, doc_key, strokes_json, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id, doc_key) DO UPDATE SET
           strokes_json = excluded.strokes_json,
           updated_at = excluded.updated_at`,
      )
      .run(userId, docKey, JSON.stringify(strokes), Date.now());
  }

  deleteDocDrawingsAllUsers(docKey: string) {
    this.db.query("DELETE FROM user_drawings WHERE doc_key = ?").run(docKey);
  }

  // --- Per-user answers ---
  getUserAnswerRaw(userId: number, docKey: string): unknown | null {
    const row = this.db
      .query("SELECT sheet_json FROM user_answers WHERE user_id = ? AND doc_key = ?")
      .get(userId, docKey) as { sheet_json: string } | null;
    if (!row) return null;
    try {
      return JSON.parse(row.sheet_json);
    } catch {
      return null;
    }
  }

  getAllUserAnswersRaw(userId: number): Record<string, unknown> {
    const rows = this.db
      .query("SELECT doc_key, sheet_json FROM user_answers WHERE user_id = ?")
      .all(userId) as Array<{ doc_key: string; sheet_json: string }>;
    const out: Record<string, unknown> = {};
    for (const r of rows) {
      try {
        out[r.doc_key] = JSON.parse(r.sheet_json);
      } catch {}
    }
    return out;
  }

  saveUserAnswer(userId: number, docKey: string, sheet: unknown | null, updatedAt = Date.now()) {
    if (sheet === null) {
      this.db.query("DELETE FROM user_answers WHERE user_id = ? AND doc_key = ?").run(userId, docKey);
      return;
    }
    this.db
      .query(
        `INSERT INTO user_answers (user_id, doc_key, sheet_json, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id, doc_key) DO UPDATE SET
           sheet_json = excluded.sheet_json,
           updated_at = excluded.updated_at`,
      )
      .run(userId, docKey, JSON.stringify(sheet), updatedAt);
  }

  deleteDocAnswersAllUsers(docKey: string) {
    this.db.query("DELETE FROM user_answers WHERE doc_key = ?").run(docKey);
  }

  // --- One-time migration from legacy single-user JSON files into the first registered user ---
  migrateLegacyDataIfNeeded(
    userId: number,
    legacyState: Record<string, unknown> | null,
    legacyDrawings: Record<string, unknown[]>,
    legacyAnswers: Record<string, unknown>,
  ): boolean {
    if (this.getMeta("legacy_migrated_to_user_id")) return false;
    const tx = this.db.transaction(() => {
      const now = Date.now();
      if (legacyState && Object.keys(legacyState).length > 0) {
        const cleanState = { ...legacyState };
        if (Array.isArray(cleanState.unsyncedDocs)) {
          const cur = this.getUnsyncedDocs();
          this.setUnsyncedDocs([...cur, ...(cleanState.unsyncedDocs.filter((x): x is string => typeof x === "string"))]);
          delete cleanState.unsyncedDocs;
        }
        this.saveUserState(userId, cleanState, typeof cleanState.updatedAt === "number" ? cleanState.updatedAt : now);
      }
      for (const [docKey, strokes] of Object.entries(legacyDrawings)) {
        if (Array.isArray(strokes) && strokes.length > 0) {
          this.saveUserDrawings(userId, docKey, strokes);
        }
      }
      for (const [docKey, sheet] of Object.entries(legacyAnswers)) {
        if (sheet && typeof sheet === "object") {
          const sObj = sheet as Record<string, unknown>;
          this.saveUserAnswer(userId, docKey, sheet, typeof sObj.updatedAt === "number" ? sObj.updatedAt : now);
        }
      }
      this.setMeta("legacy_migrated_to_user_id", String(userId));
    });
    tx();
    return true;
  }

  close() {
    this.db.close();
  }
}

export function parseSessionCookie(cookieHeader: string | null): string {
  if (!cookieHeader) return "";
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const name = part.slice(0, eq).trim();
    if (name === SESSION_COOKIE_NAME) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return "";
}

export function buildSessionCookieHeader(token: string, maxAgeSec = Math.floor(SESSION_TTL_MS / 1000)): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

export function buildClearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
