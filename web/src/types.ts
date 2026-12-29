export type DrawTool = "pen" | "highlighter";
export type ViewportTool = "select" | "pan" | "pen" | "highlighter" | "eraser";
export type PenStyle = "fountain" | "ballpoint";
export type LayoutMode = "stream" | "single" | "spread";
export type AnswerMode = "abcde" | "abcd" | "ce";
export type PdfCategory = "edital" | "gabarito" | "objetiva" | "discursiva" | "outros";

export interface StrokePoint {
  x: number;
  y: number;
  p?: number;
  t?: number;
}

export interface StrokeBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface Stroke {
  id: string;
  pageNum: number;
  tool: DrawTool;
  color: string;
  width: number;
  opacity?: number;
  penStyle?: PenStyle;
  hasPressure?: boolean;
  points: StrokePoint[];
  rgb?: [number, number, number];
  bounds?: StrokeBounds;
  gpuBuffer?: WebGLBuffer | null;
  gpuCount?: number;
  gpuDirty?: boolean;
}

export interface PersistedStroke {
  id: string;
  pageNum: number;
  tool: DrawTool;
  color: string;
  width: number;
  opacity: number;
  penStyle?: PenStyle;
  hasPressure?: boolean;
  points: StrokePoint[];
}

export interface AnswerSubjectTag {
  start: number;
  end: number;
  subject: string;
}

export interface AnswerSheetData {
  mode: AnswerMode;
  startNum: number;
  total: number;
  penalty: number;
  responses: Record<string, string>;
  key: Record<string, string>;
  responseTimestamps: Record<string, number>;
  explanations: Record<string, string>;
  tags: AnswerSubjectTag[];
  showResults: boolean;
  updatedAt?: number;
}

export interface MappedAnswerKey {
  mode: AnswerMode;
  startNum: number;
  total: number;
  penalty: number;
  key: Record<string, string>;
  source: string;
  section: string;
  method: "pdftotext" | "tesseract-ocr";
  updatedAt: number;
}

export interface ExplanationLink {
  title: string;
  url: string;
}

export interface QuestionExplanation {
  question?: string;
  answer?: string;
  explanation?: string;
  summary?: string;
  topic?: string;
  links?: ExplanationLink[];
  generatedBy?: string;
  updatedAt?: number;
}

export interface ExplanationDoc {
  examRel?: string;
  mode?: AnswerMode;
  startNum?: number;
  total?: number;
  questions: Record<string, QuestionExplanation>;
  updatedAt?: number;
}

export interface CatalogFile {
  name: string;
  relPath: string;
  url: string;
  size: number;
  mtimeMs?: number;
  folder: string;
  category?: PdfCategory;
  state?: string;
  year?: string;
  synced?: boolean;
}

export interface PublicUser {
  id: number;
  username: string;
  displayName: string;
  role: "admin" | "user";
}

export interface DockPosition {
  left: number;
  top: number;
}

export interface AppViewState {
  layoutMode: LayoutMode;
  shaderMode: number;
  sharpen: number;
  tool: ViewportTool;
  optionsOpen: boolean;
  drawDockPos: DockPosition | null;
  scrollDockPos: DockPosition | null;
}

export interface AppSearchState {
  catalogQuery: string;
  hiddenCategories: string[];
  hiddenCargos?: string[];
  stateFilter: string[] | string;
  yearFilter: string[] | string;
}

export interface AppDrawState {
  penColor: string;
  penWidth: number;
  highlighterColor: string;
  highlighterWidth: number;
  penStyle: PenStyle;
  penOnlyMode: boolean;
}

export interface AppState {
  sidebarOpen: boolean;
  sidebarWidth: number;
  answerPanelWidth: number;
  activePane: "primary" | "secondary";
  splitOpen: boolean;
  primaryDoc: string | null;
  secondaryDoc: string | null;
  pages: Record<string, number>;
  view: AppViewState;
  search: AppSearchState;
  draw: AppDrawState;
  updatedAt: number;
}

declare global {
  var __PDFV_USER_ID__: number | null | undefined;
}
