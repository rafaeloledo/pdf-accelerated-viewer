import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { AppDatabase, sanitizePlainText } from "../server/db";

const ROOT = path.resolve(import.meta.dir, "..");
const STATE_DIR = process.env.STATE_DIR?.trim() ? path.resolve(process.env.STATE_DIR.trim()) : path.join(ROOT, "state");

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!existsSync(filePath)) return fallback;
    const raw = readFileSync(filePath, "utf8");
    return raw.trim() ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function usage() {
  console.log(`Uso: bun run users <comando> [argumentos]

Comandos:
  add <usuario> <senha> [nome] [--admin]   Cria usuário (primeiro usuário vira admin e migra JSONs legados)
  list                                     Lista usuários cadastrados
  passwd <usuario> <nova_senha>            Redefine senha e invalida sessões do usuário
  delete <usuario>                         Remove usuário e todos os seus dados/sessões
  messages                                 Lista mensagens internas de solicitação de acesso
  messages-done <id>                       Marca mensagem como resolvida
  messages-delete <id>                     Remove uma mensagem interna`);
}

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === "--help" || cmd === "-h") {
  usage();
  process.exit(0);
}

const db = new AppDatabase(STATE_DIR);

try {
  switch (cmd) {
    case "add": {
      const flags = new Set(args.slice(1).filter((a) => a.startsWith("--")));
      const pos = args.slice(1).filter((a) => !a.startsWith("--"));
      const [username, password, displayName] = pos;
      if (!username || !password) {
        console.error("Erro: informe <usuario> e <senha>.");
        usage();
        process.exit(1);
      }
      const { user, isFirstUser } = await db.registerUser(username, password, displayName, flags.has("--admin"));
      let migrated = false;
      if (isFirstUser) {
        const legacyState = readJson<Record<string, unknown> | null>(path.join(STATE_DIR, "state.json"), null);
        const legacyDrawings = readJson<Record<string, unknown[]>>(path.join(STATE_DIR, "drawings.json"), {});
        const legacyAnswers = readJson<Record<string, unknown>>(path.join(STATE_DIR, "answers.json"), {});
        migrated = db.migrateLegacyDataIfNeeded(user.id, legacyState, legacyDrawings, legacyAnswers);
      }
      console.log(
        `OK: usuário '${user.username}' criado (id=${user.id}, role=${user.role}${migrated ? ", dados legados migrados" : ""})`,
      );
      break;
    }

    case "list": {
      const users = db.listUsers();
      if (users.length === 0) {
        console.log("Nenhum usuário cadastrado.");
        break;
      }
      for (const u of users) {
        const dt = new Date(u.createdAt).toLocaleString("pt-BR");
        console.log(`#${u.id}\t${u.username}\t(${u.role})\t${u.displayName}\tcriado em ${dt}`);
      }
      break;
    }

    case "passwd": {
      const [username, newPassword] = args.slice(1);
      if (!username || !newPassword) {
        console.error("Erro: informe <usuario> e <nova_senha>.");
        process.exit(1);
      }
      const ok = await db.updateUserPassword(username, newPassword);
      if (!ok) {
        console.error(`Usuário '${username}' não encontrado.`);
        process.exit(1);
      }
      console.log(`OK: senha atualizada para '${username}' (sessões anteriores encerradas).`);
      break;
    }

    case "delete": {
      const [username] = args.slice(1);
      if (!username) {
        console.error("Erro: informe <usuario>.");
        process.exit(1);
      }
      const ok = db.deleteUser(username);
      if (!ok) {
        console.error(`Usuário '${username}' não encontrado.`);
        process.exit(1);
      }
      console.log(`OK: usuário '${username}' removido.`);
      break;
    }

    case "messages": {
      const msgs = db.listAccessMessages(100);
      if (msgs.length === 0) {
        console.log("Nenhuma mensagem interna recebida.");
        break;
      }
      for (const m of msgs) {
        const dt = new Date(m.createdAt).toLocaleString("pt-BR");
        const safeName = sanitizePlainText(m.senderName, 60, false);
        const safeUser = m.desiredUsername ? ` | desejado: @${m.desiredUsername}` : "";
        const safeMsg = sanitizePlainText(m.message, 500, true).replace(/\n/g, "\n    ");
        console.log(`[#${m.id}] (${m.status}) ${dt} — ${safeName}${safeUser} [IP: ${m.clientIp || "?"}]`);
        console.log(`    ${safeMsg}`);
      }
      break;
    }

    case "messages-done": {
      const id = Number(args[1]);
      if (!Number.isInteger(id) || id <= 0) {
        console.error("Erro: informe um ID numérico válido.");
        process.exit(1);
      }
      const ok = db.updateAccessMessageStatus(id, "resolved");
      console.log(ok ? `OK: mensagem #${id} marcada como resolvida.` : `Mensagem #${id} não encontrada.`);
      if (!ok) process.exit(1);
      break;
    }

    case "messages-delete": {
      const id = Number(args[1]);
      if (!Number.isInteger(id) || id <= 0) {
        console.error("Erro: informe um ID numérico válido.");
        process.exit(1);
      }
      const ok = db.deleteAccessMessage(id);
      console.log(ok ? `OK: mensagem #${id} removida.` : `Mensagem #${id} não encontrada.`);
      if (!ok) process.exit(1);
      break;
    }

    default:
      console.error(`Comando desconhecido: ${cmd}`);
      usage();
      process.exit(1);
  }
} finally {
  db.close();
}
