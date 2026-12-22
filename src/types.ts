export type EmotionCue =
  | 'neutral'
  | 'happy'
  | 'excited'
  | 'curious'
  | 'sad'
  | 'frustrated'
  | 'stressed'
  | 'grateful'
  | 'calm';

export type EngineMode = 'native' | 'offline';
export type ReasoningEffort = 'fast' | 'deep';
export type WorkspaceView = 'chat' | 'memory' | 'model' | 'apps';
export type ThemeMode = 'dark' | 'light';

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  speechLang: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'auto', label: 'Auto-Detect', nativeLabel: 'Auto', speechLang: 'en-US' },
  { code: 'en', label: 'English', nativeLabel: 'English', speechLang: 'en-US' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', speechLang: 'bn-BD' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', speechLang: 'es-ES' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', speechLang: 'fr-FR' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', speechLang: 'de-DE' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLang: 'hi-IN' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', speechLang: 'ja-JP' },
  { code: 'ko', label: 'Korean', nativeLabel: '한국어', speechLang: 'ko-KR' },
  { code: 'zh', label: 'Chinese', nativeLabel: '中文', speechLang: 'zh-CN' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', speechLang: 'ar-SA' },
  { code: 'pt', label: 'Portuguese', nativeLabel: 'Português', speechLang: 'pt-BR' },
];

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  kind: 'image' | 'video' | 'document';
  size: number;
  base64Data?: string;
  previewUrl?: string;
  textContent?: string;
}

export interface CitationSource {
  url: string;
  title?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  emotion?: EmotionCue;
  engineUsed?: 'Spark 1 Native' | 'Spark 1 Live Search' | 'Spark 1 Offline';
  sources?: CitationSource[];
  attachments?: Omit<AttachmentItem, 'base64Data'>[];
  feedback?: 'up' | 'down' | null;
  memorySaved?: string[];
  error?: {
    message: string;
    canRetry: boolean;
    suggestOffline: boolean;
  };
  tokenCount?: number;
  learnedTokens?: number;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface MemoryItem {
  id: string;
  content: string;
  category: 'preference' | 'fact' | 'personal' | 'project' | 'general';
  createdAt: number;
  updatedAt: number;
  source?: 'auto' | 'manual';
  weight: number;
}

export interface LearnedDocumentEntry {
  title: string;
  summary: string;
  url?: string;
  sourceName: string;
  learnedAt: number;
}

export interface SparkCoreSnapshot {
  vocab: Record<string, number>;
  idToToken: string[];
  tokenFrequencies: Record<string, number>;
  tokenWeights: Record<string, number>;
  transitions: Record<string, Record<string, number>>;
  trigrams: Record<string, Record<string, number>>;
  learnedDocuments: LearnedDocumentEntry[];
  learnedFacts: Array<{
    subject: string;
    predicate: string;
    object: string;
    updatedAt: number;
    confidence: number;
  }>;
  interactionCount: number;
  positiveFeedbackCount: number;
  negativeFeedbackCount: number;
}

export interface TokenSpan {
  token: string;
  id: number;
  start: number;
  end: number;
  weight: number;
  frequency: number;
  isNew: boolean;
}

export interface GeneratedHtmlApp {
  id: string;
  title: string;
  code: string;
  createdAt: number;
  messageId?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  language: string;
  engineMode: EngineMode;
  reasoningEffort: ReasoningEffort;
  webSearch: boolean;
  autoMemory: boolean;
  voiceReply: boolean;
}

export interface MahigoAccountUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: number;
  lastLoginAt: number;
  hasSyncedWorkspace: boolean;
  workspaceUpdatedAt: number | null;
}

