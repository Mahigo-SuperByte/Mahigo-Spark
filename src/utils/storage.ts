import type {
  AppSettings,
  Conversation,
  GeneratedHtmlApp,
  MemoryItem,
  SparkCoreSnapshot,
} from '../types';
import { createInitialSparkCore } from '../engine/sparkCore';

const KEYS = {
  conversations: 'mahigo_spark_conversations_v1',
  memories: 'mahigo_spark_memories_v1',
  sparkCore: 'mahigo_spark_core_v1',
  settings: 'mahigo_spark_settings_v1',
  apps: 'mahigo_spark_apps_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'auto',
  engineMode: 'native',
  reasoningEffort: 'fast',
  webSearch: true,
  autoMemory: true,
  voiceReply: false,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadConversations(): Conversation[] {
  const data = safeRead<Conversation[]>(KEYS.conversations, []);
  return Array.isArray(data) ? data : [];
}

export function saveConversations(conversations: Conversation[]): void {
  // Trim inline base64 previews to keep localStorage lightweight and private
  const cleaned = conversations.slice(0, 60).map((c) => ({
    ...c,
    messages: c.messages.map((m) => ({
      ...m,
      attachments: m.attachments?.map((att) => ({
        id: att.id,
        name: att.name,
        mimeType: att.mimeType,
        kind: att.kind,
        size: att.size,
      })),
    })),
  }));
  safeWrite(KEYS.conversations, cleaned);
}

export function loadMemories(): MemoryItem[] {
  const data = safeRead<MemoryItem[]>(KEYS.memories, []);
  return Array.isArray(data) ? data : [];
}

export function saveMemories(memories: MemoryItem[]): void {
  safeWrite(KEYS.memories, memories);
}

export function loadSparkCore(): SparkCoreSnapshot {
  const saved = safeRead<Partial<SparkCoreSnapshot> | null>(KEYS.sparkCore, null);
  if (
    saved &&
    saved.vocab &&
    Array.isArray(saved.idToToken) &&
    saved.tokenWeights &&
    saved.transitions &&
    Array.isArray(saved.learnedFacts)
  ) {
    return {
      vocab: saved.vocab,
      idToToken: saved.idToToken,
      tokenFrequencies: saved.tokenFrequencies ?? {},
      tokenWeights: saved.tokenWeights,
      transitions: saved.transitions,
      trigrams: saved.trigrams ?? {},
      learnedDocuments: Array.isArray(saved.learnedDocuments) ? saved.learnedDocuments : [],
      learnedFacts: saved.learnedFacts,
      interactionCount: saved.interactionCount ?? 0,
      positiveFeedbackCount: saved.positiveFeedbackCount ?? 0,
      negativeFeedbackCount: saved.negativeFeedbackCount ?? 0,
    };
  }
  return createInitialSparkCore();
}

export function saveSparkCore(core: SparkCoreSnapshot): void {
  safeWrite(KEYS.sparkCore, core);
}

export function loadSettings(): AppSettings {
  const saved = safeRead<Partial<AppSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    engineMode: saved.engineMode === 'offline' ? 'offline' : 'native',
    theme: saved.theme === 'light' ? 'light' : 'dark',
  };
}

export function saveSettings(settings: AppSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function loadSavedApps(): GeneratedHtmlApp[] {
  const data = safeRead<GeneratedHtmlApp[]>(KEYS.apps, []);
  return Array.isArray(data) ? data : [];
}

export function saveSavedApps(apps: GeneratedHtmlApp[]): void {
  safeWrite(KEYS.apps, apps.slice(0, 30));
}

export function exportBrainBundle(
  memories: MemoryItem[],
  sparkCore: SparkCoreSnapshot,
  apps: GeneratedHtmlApp[]
): string {
  return JSON.stringify(
    {
      format: 'mahigo-spark-brain-v1',
      exportedAt: new Date().toISOString(),
      memories,
      sparkCore,
      apps,
    },
    null,
    2
  );
}

export function parseBrainBundle(raw: string): {
  memories: MemoryItem[];
  sparkCore: SparkCoreSnapshot;
  apps: GeneratedHtmlApp[];
} | null {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    const memories = Array.isArray(parsed.memories) ? (parsed.memories as MemoryItem[]) : [];
    const apps = Array.isArray(parsed.apps) ? (parsed.apps as GeneratedHtmlApp[]) : [];
    const core = parsed.sparkCore as SparkCoreSnapshot | undefined;
    if (!core || !core.vocab || !Array.isArray(core.idToToken)) return null;
    return { memories, sparkCore: core, apps };
  } catch {
    return null;
  }
}

export function clearAllLocalData(): void {
  for (const key of Object.values(KEYS)) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}
