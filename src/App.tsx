import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Brain,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  UserCircle2,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { MahirinoMascot } from './components/MahirinoMascot';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { ChatComposer } from './components/ChatComposer';
import { MemoryVaultView } from './components/MemoryVaultView';
import { ModelStudioView } from './components/ModelStudioView';
import { AppStudioPanel } from './components/AppStudioPanel';
import { AccountModal } from './components/AccountModal';
import { detectEmotion } from './engine/emotion';
import {
  applyFeedbackToWeights,
  createInitialSparkCore,
  extractMemoriesFromPrompt,
  learnFromOnlineDocument,
  resolveNativeResponse,
  trainOnText,
} from './engine/sparkCore';
import { analyzeImageLocally, analyzeVideoLocally } from './engine/mediaAnalyzer';
import { extractHtmlAppsFromText } from './engine/markdown';
import {
  clearAllLocalData,
  exportBrainBundle,
  loadConversations,
  loadMemories,
  loadSavedApps,
  loadSettings,
  loadSparkCore,
  parseBrainBundle,
  saveConversations,
  saveMemories,
  saveSavedApps,
  saveSettings,
  saveSparkCore,
} from './utils/storage';
import type {
  AppSettings,
  AttachmentItem,
  ChatMessage,
  CitationSource,
  Conversation,
  EmotionCue,
  GeneratedHtmlApp,
  MahigoAccountUser,
  MemoryItem,
  SparkCoreSnapshot,
  WorkspaceView,
} from './types';

function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function isTextDocument(file: File): boolean {
  const name = file.name.toLowerCase();
  if (file.type.startsWith('text/')) return true;
  if (file.type === 'application/json') return true;
  return /\.(txt|md|csv|json|html|css|js|jsx|ts|tsx|py|xml|yml|yaml|log)$/i.test(name);
}

const STARTER_PROMPTS = [
  {
    title: 'What is Bangladesh?',
    subtitle: 'Geography, capital, culture, and key facts',
  },
  {
    title: 'What is Nintendo?',
    subtitle: 'History, consoles, and iconic franchises',
  },
  {
    title: 'Create an HTML calculator app',
    subtitle: 'Builds a live interactive app in App Studio',
  },
  {
    title: 'Remember my favorite studio is Nintendo',
    subtitle: 'Saves directly to your private Memory Vault',
  },
];

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeConvId, setActiveConvId] = useState<string | null>(() => {
    const existing = loadConversations();
    return existing[0]?.id ?? null;
  });
  const [memories, setMemories] = useState<MemoryItem[]>(() => loadMemories());
  const [sparkCore, setSparkCore] = useState<SparkCoreSnapshot>(() => loadSparkCore());
  const [savedApps, setSavedApps] = useState<GeneratedHtmlApp[]>(() => loadSavedApps());

  const [view, setView] = useState<WorkspaceView>('chat');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [studioDrawerOpen, setStudioDrawerOpen] = useState(false);
  const [activeAppId, setActiveAppId] = useState<string | null>(null);

  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [currentMood, setCurrentMood] = useState<EmotionCue>('neutral');
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [savedMsgMemoryId, setSavedMsgMemoryId] = useState<string | null>(null);
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [toastText, setToastText] = useState<string | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [accountUser, setAccountUser] = useState<MahigoAccountUser | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText((prev) => (prev === msg ? null : prev)), 2600);
  }, []);

  // Sync dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Persist local private state
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveMemories(memories);
  }, [memories]);

  useEffect(() => {
    saveSparkCore(sparkCore);
  }, [sparkCore]);

  useEffect(() => {
    saveSavedApps(savedApps);
  }, [savedApps]);

  // Track real browser connectivity
  useEffect(() => {
    const onOnline = () => setIsBrowserOnline(true);
    const onOffline = () => setIsBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) ?? null,
    [conversations, activeConvId]
  );

  const activeApp = useMemo(
    () => savedApps.find((a) => a.id === activeAppId) ?? savedApps[0] ?? null,
    [savedApps, activeAppId]
  );

  // Auto scroll on new messages
  useEffect(() => {
    if (view === 'chat') {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeConversation?.messages.length, isStreaming, view]);

  // Live mood preview while typing
  useEffect(() => {
    if (!draft.trim()) return;
    const analysis = detectEmotion(draft);
    if (analysis.intensity >= 0.45) {
      setCurrentMood(analysis.mascotMood);
    }
  }, [draft]);

  // Close mobile sidebar or studio on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        setStudioDrawerOpen(false);
        setAccountModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSaveWorkspaceToServer = useCallback(async () => {
    if (!authToken) throw new Error('Sign in to your Mahigo Account first.');
    const workspace = {
      conversations,
      memories,
      sparkCore,
      savedApps,
      settings,
    };
    const res = await fetch('/api/account/sync', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ workspace }),
    });
    const data = (await res.json()) as { updatedAt?: number; error?: string };
    if (!res.ok) throw new Error(data.error || 'Could not back up workspace.');
    setAccountUser((prev) =>
      prev ? { ...prev, hasSyncedWorkspace: true, workspaceUpdatedAt: data.updatedAt ?? Date.now() } : prev
    );
    showToast('Workspace saved to Mahigo server');
  }, [authToken, conversations, memories, sparkCore, savedApps, settings, showToast]);

  const handleLoadWorkspaceFromServer = useCallback(async () => {
    if (!authToken) throw new Error('Sign in to your Mahigo Account first.');
    const res = await fetch('/api/account/sync', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = (await res.json()) as {
      workspace?: {
        conversations?: Conversation[];
        memories?: MemoryItem[];
        sparkCore?: SparkCoreSnapshot;
        savedApps?: GeneratedHtmlApp[];
        settings?: AppSettings;
      } | null;
      updatedAt?: number | null;
      error?: string;
    };
    if (!res.ok) throw new Error(data.error || 'Could not restore workspace.');
    const w = data.workspace;
    if (!w) throw new Error('No saved workspace found on the server yet.');
    if (Array.isArray(w.conversations)) {
      setConversations(w.conversations);
      setActiveConvId(w.conversations[0]?.id ?? null);
    }
    if (Array.isArray(w.memories)) setMemories(w.memories);
    if (w.sparkCore && typeof w.sparkCore === 'object') setSparkCore(w.sparkCore);
    if (Array.isArray(w.savedApps)) setSavedApps(w.savedApps);
    if (w.settings && typeof w.settings === 'object') setSettings((prev) => ({ ...prev, ...w.settings }));
    showToast('Workspace restored from Mahigo server');
  }, [authToken, showToast]);

  const startNewChat = useCallback(() => {
    setActiveConvId(null);
    setView('chat');
    setCurrentMood('neutral');
    setSidebarOpen(false);
    setDraft('');
    setAttachments([]);
    setAttachmentError(null);
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (activeConvId === id) {
          setActiveConvId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeConvId]
  );

  const handleAddMemory = useCallback(
    (content: string, category: MemoryItem['category'], source: 'auto' | 'manual' = 'manual') => {
      const cleaned = content.trim();
      if (!cleaned) return false;
      let added = false;
      setMemories((prev) => {
        const duplicate = prev.some((m) => m.content.toLowerCase() === cleaned.toLowerCase());
        if (duplicate) return prev;
        added = true;
        return [
          {
            id: makeId('mem'),
            content: cleaned,
            category,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            source,
            weight: 0.85,
          },
          ...prev,
        ];
      });
      if (source === 'manual') {
        setSparkCore((prev) => trainOnText(prev, cleaned, 0.08).nextCore);
        showToast('Saved to Memory Vault');
      }
      return added;
    },
    [showToast]
  );

  const handleUpdateMemory = useCallback(
    (id: string, content: string, category: MemoryItem['category']) => {
      setMemories((prev) =>
        prev.map((m) => (m.id === id ? { ...m, content, category, updatedAt: Date.now() } : m))
      );
      showToast('Memory updated');
    },
    [showToast]
  );

  const handleDeleteMemory = useCallback((id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleClearMemories = useCallback(() => {
    setMemories([]);
    showToast('Memory Vault cleared');
  }, [showToast]);

  const registerHtmlApp = useCallback(
    (code: string, title: string, messageId?: string, openPreview = false) => {
      const id = makeId('app');
      const newApp: GeneratedHtmlApp = {
        id,
        title: title.trim() || 'Spark App',
        code,
        createdAt: Date.now(),
        messageId,
      };
      setSavedApps((prev) => {
        const existing = prev.find((a) => a.code === code);
        if (existing) {
          setActiveAppId(existing.id);
          return prev;
        }
        setActiveAppId(id);
        return [newApp, ...prev];
      });
      if (openPreview) {
        setStudioDrawerOpen(true);
      }
    },
    []
  );

  const handlePreviewFromMarkdown = useCallback(
    (code: string, title: string) => {
      registerHtmlApp(code, title, undefined, true);
    },
    [registerHtmlApp]
  );

  const handleDeleteApp = useCallback(
    (id: string) => {
      setSavedApps((prev) => {
        const next = prev.filter((a) => a.id !== id);
        if (activeAppId === id) {
          setActiveAppId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeAppId]
  );

  const handleAddAttachments = useCallback(async (files: FileList | File[]) => {
    setAttachmentError(null);
    const list = Array.from(files).slice(0, 4);
    const MAX_BYTES = 12 * 1024 * 1024;
    const additions: AttachmentItem[] = [];

    for (const file of list) {
      if (file.size > MAX_BYTES) {
        setAttachmentError(`${file.name} is larger than 12 MB. Please choose a smaller file.`);
        continue;
      }

      if (file.type.startsWith('image/')) {
        const dataUrl = await readFileAsBase64(file);
        additions.push({
          id: makeId('att'),
          name: file.name,
          mimeType: file.type,
          kind: 'image',
          size: file.size,
          base64Data: dataUrl,
          previewUrl: dataUrl,
        });
      } else if (file.type.startsWith('video/')) {
        const dataUrl = await readFileAsBase64(file);
        additions.push({
          id: makeId('att'),
          name: file.name,
          mimeType: file.type,
          kind: 'video',
          size: file.size,
          base64Data: dataUrl,
        });
      } else if (file.type === 'application/pdf') {
        const dataUrl = await readFileAsBase64(file);
        additions.push({
          id: makeId('att'),
          name: file.name,
          mimeType: file.type,
          kind: 'document',
          size: file.size,
          base64Data: dataUrl,
        });
      } else if (isTextDocument(file)) {
        const textContent = await file.text();
        additions.push({
          id: makeId('att'),
          name: file.name,
          mimeType: file.type || 'text/plain',
          kind: 'document',
          size: file.size,
          textContent,
        });
      } else {
        setAttachmentError(`Unsupported file type for ${file.name}. Attach images, videos, PDFs, or text/code documents.`);
      }
    }

    if (additions.length > 0) {
      setAttachments((prev) => [...prev, ...additions].slice(0, 4));
    }
  }, []);

  const handleRemoveAttachment = useCallback((id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    setAttachmentError(null);
  }, []);

  const speakMessage = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        showToast('Read aloud is not supported in this browser.');
        return;
      }
      window.speechSynthesis.cancel();
      const plain = text
        .replace(/```[\s\S]*?```/g, ' (Code block omitted.) ')
        .replace(/[#*_`>\[\]]/g, '')
        .slice(0, 1200);
      const utter = new SpeechSynthesisUtterance(plain);
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    },
    [showToast]
  );

  const sendMessage = useCallback(
    async (overridePrompt?: string, forceOffline = false) => {
      const promptText = (overridePrompt !== undefined ? overridePrompt : draft).trim();
      const currentAttachments = overridePrompt !== undefined ? [] : [...attachments];

      if (!promptText && currentAttachments.length === 0) return;
      if (isStreaming) return;

      setView('chat');
      setAttachmentError(null);
      if (overridePrompt === undefined) {
        setDraft('');
        setAttachments([]);
      }

      const emotion = detectEmotion(promptText);
      setCurrentMood(emotion.mascotMood);

      // 1. Dynamically train Spark 1 Core weights & tokenizer on user input
      const trained = trainOnText(sparkCore, promptText || currentAttachments.map((a) => a.name).join(' '));
      let nextCore = trained.nextCore;
      setSparkCore(nextCore);

      // 2. Automatically extract memories when enabled
      const savedMemoryTexts: string[] = [];
      let updatedMemories = memories;
      if (settings.autoMemory && promptText) {
        const extracted = extractMemoriesFromPrompt(promptText);
        if (extracted.length > 0) {
          const newItems: MemoryItem[] = [];
          for (const item of extracted) {
            const exists = updatedMemories.some((m) => m.content.toLowerCase() === item.content.toLowerCase());
            if (!exists) {
              newItems.push({
                id: makeId('mem'),
                content: item.content,
                category: item.category,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                source: 'auto',
                weight: 0.9,
              });
              savedMemoryTexts.push(item.content);
            }
          }
          if (newItems.length > 0) {
            updatedMemories = [...newItems, ...updatedMemories];
            setMemories(updatedMemories);
          }
        }
      }

      // 3. Ensure active conversation exists
      const targetConvId = activeConvId ?? makeId('conv');
      const existingConv = conversations.find((c) => c.id === targetConvId);

      const userMessage: ChatMessage = {
        id: makeId('msg'),
        role: 'user',
        content: promptText || `Analyze attached file${currentAttachments.length > 1 ? 's' : ''}`,
        createdAt: Date.now(),
        emotion: emotion.cue,
        attachments: currentAttachments.map(({ base64Data: _b, ...rest }) => rest),
        memorySaved: savedMemoryTexts.length > 0 ? savedMemoryTexts : undefined,
        tokenCount: trained.tokenCount,
        learnedTokens: trained.newTokens.length,
      };

      const assistantMsgId = makeId('msg');
      const shouldUseOffline = forceOffline || settings.engineMode === 'offline' || !isBrowserOnline;

      const placeholderAssistant: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        emotion: emotion.mascotMood,
        engineUsed: shouldUseOffline ? 'Spark 1 Offline' : 'Spark 1 Native',
      };

      const titleSnippet =
        (promptText || currentAttachments[0]?.name || 'New chat').slice(0, 42) +
        ((promptText || '').length > 42 ? '…' : '');

      setConversations((prev) => {
        if (existingConv) {
          return prev
            .map((c) =>
              c.id === targetConvId
                ? { ...c, updatedAt: Date.now(), messages: [...c.messages, userMessage, placeholderAssistant] }
                : c
            )
            .sort((a, b) => b.updatedAt - a.updatedAt);
        }
        return [
          {
            id: targetConvId,
            title: titleSnippet,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            messages: [userMessage, placeholderAssistant],
          },
          ...prev,
        ];
      });
      setActiveConvId(targetConvId);

      const patchAssistant = (patch: Partial<ChatMessage>) => {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  updatedAt: Date.now(),
                  messages: c.messages.map((m) => (m.id === assistantMsgId ? { ...m, ...patch } : m)),
                }
              : c
          )
        );
      };

      // 4A. Real local image / video pixel & metadata analysis (100% on-device)
      const imageAtt = currentAttachments.find((a) => a.kind === 'image' && a.base64Data);
      const videoAtt = currentAttachments.find((a) => a.kind === 'video' && a.base64Data);
      if (imageAtt || videoAtt) {
        setIsStreaming(true);
        try {
          const analyses: string[] = [];
          if (imageAtt?.base64Data) {
            const res = await analyzeImageLocally(imageAtt.base64Data, imageAtt.name, imageAtt.size, imageAtt.mimeType);
            analyses.push(res.summaryMarkdown);
          }
          if (videoAtt?.base64Data) {
            const res = await analyzeVideoLocally(videoAtt.base64Data, videoAtt.name, videoAtt.size, videoAtt.mimeType);
            analyses.push(res.summaryMarkdown);
          }
          const reply = analyses.join('\n\n---\n\n');
          const afterTrain = trainOnText(nextCore, reply, 0.03);
          setSparkCore(afterTrain.nextCore);
          patchAssistant({
            content: reply,
            engineUsed: 'Spark 1 Native',
            tokenCount: afterTrain.tokenCount,
            learnedTokens: afterTrain.newTokens.length,
          });
          if (settings.voiceReply) speakMessage(reply);
        } catch (err) {
          patchAssistant({
            content: '',
            error: {
              message: err instanceof Error ? err.message : 'Could not analyze the attached media file locally.',
              canRetry: false,
              suggestOffline: false,
            },
          });
        } finally {
          setIsStreaming(false);
        }
        return;
      }

      // 4B. Resolve locally through Spark 1 Native Core (memories, documents, math, HTML apps, learned knowledge)
      const textDoc = currentAttachments.find((a) => a.textContent);
      const nativeResult = resolveNativeResponse(
        promptText,
        nextCore,
        updatedMemories,
        savedMemoryTexts,
        textDoc ? { name: textDoc.name, textContent: textDoc.textContent } : undefined
      );

      if (nativeResult.matched || shouldUseOffline || !settings.webSearch) {
        const afterTrain = trainOnText(nextCore, nativeResult.reply, 0.03);
        setSparkCore(afterTrain.nextCore);
        patchAssistant({
          content: nativeResult.reply,
          engineUsed: shouldUseOffline ? 'Spark 1 Offline' : 'Spark 1 Native',
          tokenCount: afterTrain.tokenCount,
          learnedTokens: afterTrain.newTokens.length,
        });
        const htmlApps = extractHtmlAppsFromText(nativeResult.reply);
        if (htmlApps.length > 0) {
          registerHtmlApp(htmlApps[0].code, htmlApps[0].title, assistantMsgId, true);
        }
        if (settings.voiceReply) speakMessage(nativeResult.reply);
        return;
      }

      // 4C. Live public web search (Wikipedia + DuckDuckGo — zero external LLM, trains Spark 1 weights!)
      setIsStreaming(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const langParam = settings.language === 'auto' ? 'en' : settings.language;
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(promptText)}&lang=${encodeURIComponent(langParam)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as {
          query?: string;
          results?: Array<{
            title: string;
            summary: string;
            url: string;
            sourceName: string;
            relatedTopics?: Array<{ title: string; snippet: string; url: string }>;
          }>;
          error?: string;
        };

        const hits = Array.isArray(data.results) ? data.results : [];
        if (hits.length > 0) {
          const top = hits[0];
          const learned = learnFromOnlineDocument(nextCore, {
            title: top.title,
            summary: top.summary,
            url: top.url,
            sourceName: top.sourceName,
          });
          nextCore = learned.nextCore;
          setSparkCore(nextCore);

          const relatedBlock =
            top.relatedTopics && top.relatedTopics.length > 0
              ? `\n\n**Related topics:**\n${top.relatedTopics
                  .map((r) => `- [${r.title}](${r.url})${r.snippet ? ` — ${r.snippet.slice(0, 100)}` : ''}`)
                  .join('\n')}`
              : '';

          const fullReply = `**${top.title}**\n\n${top.summary}${relatedBlock}\n\n*Learned into Spark 1's local weights from ${top.sourceName} so you can also recall it offline.*`;
          const sources: CitationSource[] = hits
            .filter((h) => h.url && h.url.startsWith('http'))
            .map((h) => ({ url: h.url, title: `${h.title} · ${h.sourceName}` }));

          patchAssistant({
            content: fullReply,
            engineUsed: 'Spark 1 Live Search',
            sources: sources.length > 0 ? sources : undefined,
            tokenCount: learned.tokenCount,
            learnedTokens: learned.newTokens.length,
          });
          if (settings.voiceReply) speakMessage(fullReply);
        } else {
          patchAssistant({
            content: `I searched public Wikipedia and DuckDuckGo for **${promptText}**, but didn't find a verified exact match—so I won't guess or show unrelated articles.\n\nTry rephrasing with more context, or teach me directly by typing \`Remember that ${promptText} is ...\`.`,
            engineUsed: 'Spark 1 Live Search',
            tokenCount: trained.tokenCount,
            learnedTokens: trained.newTokens.length,
          });
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          showToast('Search stopped');
        } else {
          patchAssistant({
            content: nativeResult.reply,
            engineUsed: 'Spark 1 Offline',
            tokenCount: trained.tokenCount,
            learnedTokens: trained.newTokens.length,
          });
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [
      draft,
      attachments,
      isStreaming,
      sparkCore,
      memories,
      settings,
      activeConvId,
      conversations,
      isBrowserOnline,
      registerHtmlApp,
      speakMessage,
      showToast,
    ]
  );

  const handleStopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleFeedback = useCallback(
    (msg: ChatMessage, feedback: 'up' | 'down') => {
      if (!activeConvId) return;
      setSparkCore((prev) => applyFeedbackToWeights(prev, msg.content, feedback));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConvId
            ? {
                ...c,
                messages: c.messages.map((m) => (m.id === msg.id ? { ...m, feedback } : m)),
              }
            : c
        )
      );
      showToast(feedback === 'up' ? 'Weights reinforced positively' : 'Weights adjusted');
    },
    [activeConvId, showToast]
  );

  const handleCopyMessage = useCallback(async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 1500);
    } catch {
      // ignore
    }
  }, []);

  const handleExportBrain = useCallback(() => {
    const json = exportBrainBundle(memories, sparkCore, savedApps);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mahigo-spark-brain.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported brain data');
  }, [memories, sparkCore, savedApps, showToast]);

  const handleImportBrain = useCallback(
    (raw: string) => {
      const parsed = parseBrainBundle(raw);
      if (!parsed) return false;
      setMemories(parsed.memories);
      setSparkCore(parsed.sparkCore);
      setSavedApps(parsed.apps);
      showToast('Imported brain data');
      return true;
    },
    [showToast]
  );

  const handleResetBrain = useCallback(() => {
    clearAllLocalData();
    setConversations([]);
    setActiveConvId(null);
    setMemories([]);
    setSavedApps([]);
    setActiveAppId(null);
    setSparkCore(createInitialSparkCore());
    showToast('Local brain reset');
  }, [showToast]);

  const mascotMood = isStreaming ? 'thinking' : isListening ? 'listening' : currentMood;

  return (
    <div className="h-dvh w-full flex bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Workspace Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[264px] shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E131F] transition-transform duration-200 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Zone */}
        <div className="px-4 h-14 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80 shrink-0">
          <button
            type="button"
            onClick={() => setView('chat')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <MahirinoMascot mood={mascotMood} size={32} animate={false} />
            <div className="leading-tight">
              <div className="font-display text-[15px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                Mahigo Spark
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Spark 1 · Mahirino
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* New Chat Action */}
        <div className="p-3 shrink-0">
          <button
            type="button"
            onClick={startNewChat}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        {/* Workspace Navigation */}
        <nav className="px-2.5 space-y-0.5 shrink-0" aria-label="Workspace sections">
          {[
            { id: 'chat' as const, label: 'Chat', icon: MessageSquare },
            { id: 'memory' as const, label: 'Memory Vault', icon: Brain, count: memories.length },
            { id: 'model' as const, label: 'Model Studio', icon: SlidersHorizontal, count: sparkCore.idToToken.length },
            { id: 'apps' as const, label: 'App Studio', icon: Code2, count: savedApps.length },
          ].map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setView(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-white font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-blue-500' : ''}`} />
                  {item.label}
                </span>
                {typeof item.count === 'number' && (
                  <span className="text-xs tabular-nums text-slate-400 dark:text-slate-500">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Recent Conversations */}
        <div className="mt-4 px-3 flex-1 min-h-0 flex flex-col">
          <div className="px-2 pb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            Recent chats
          </div>
          <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
            {conversations.length === 0 ? (
              <p className="px-2 py-3 text-xs text-slate-400 dark:text-slate-500">
                Your conversations stay saved privately in this browser.
              </p>
            ) : (
              conversations.map((conv) => {
                const isActive = view === 'chat' && conv.id === activeConvId;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                      isActive
                        ? 'bg-blue-600/10 text-blue-700 dark:text-blue-300 font-medium'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveConvId(conv.id);
                        setView('chat');
                        setSidebarOpen(false);
                      }}
                      className="flex-1 text-left truncate cursor-pointer"
                    >
                      {conv.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteConversation(conv.id)}
                      aria-label={`Delete chat ${conv.title}`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded text-slate-400 hover:text-red-500 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Bottom Controls: Account, Engine Mode & Theme */}
        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => setAccountModalOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131A29] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500/60 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <UserCircle2 className={`w-3.5 h-3.5 shrink-0 ${accountUser ? 'text-emerald-500' : 'text-blue-500'}`} />
              <span className="truncate">
                {accountUser ? accountUser.displayName : 'Mahigo Account'}
              </span>
            </span>
            <span className="text-[11px] text-slate-400 shrink-0">
              {accountUser ? 'Manage' : 'Sign in'}
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              updateSettings({
                engineMode: settings.engineMode === 'native' ? 'offline' : 'native',
              })
            }
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131A29] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500/60 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              {settings.engineMode === 'offline' || !isBrowserOnline ? (
                <WifiOff className="w-3.5 h-3.5 text-amber-500" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-blue-500" />
              )}
              {settings.engineMode === 'offline'
                ? 'Offline Only'
                : !isBrowserOnline
                  ? 'No Network (Offline)'
                  : 'Spark 1 Native'}
            </span>
            <span className="text-[11px] text-slate-400">Switch</span>
          </button>

          <button
            type="button"
            onClick={() =>
              updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              {settings.theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              {settings.theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </span>
            <span className="text-[11px] capitalize text-slate-400">{settings.theme}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 px-4 sm:px-6 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#0B0F17]/90 backdrop-blur-sm flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-white truncate whitespace-nowrap">
              {view === 'chat'
                ? activeConversation?.title || 'Spark 1'
                : view === 'memory'
                  ? 'Memory Vault'
                  : view === 'model'
                    ? 'Model Studio'
                    : 'App Studio'}
            </h1>
            <span className="hidden sm:inline text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
              {settings.engineMode === 'offline' || !isBrowserOnline
                ? 'Local Core'
                : 'Native Engine'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                accountUser
                  ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-xs'
              }`}
            >
              <UserCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{accountUser ? accountUser.displayName : 'Sign in'}</span>
            </button>
            {view === 'chat' && (
              <button
                type="button"
                onClick={() => setStudioDrawerOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Code2 className="w-3.5 h-3.5 text-blue-500" />
                <span className="hidden sm:inline">App Studio</span>
              </button>
            )}
          </div>
        </header>

        {/* Workspace Split */}
        <div className="flex-1 min-h-0 flex relative overflow-hidden">
          <main className="flex-1 min-w-0 flex flex-col">
            {view === 'memory' && (
              <MemoryVaultView
                memories={memories}
                onAddMemory={(c, cat) => handleAddMemory(c, cat, 'manual')}
                onUpdateMemory={handleUpdateMemory}
                onDeleteMemory={handleDeleteMemory}
                onClearAll={handleClearMemories}
              />
            )}

            {view === 'model' && (
              <ModelStudioView
                sparkCore={sparkCore}
                onExportBrain={handleExportBrain}
                onImportBrain={handleImportBrain}
                onResetBrain={handleResetBrain}
              />
            )}

            {view === 'apps' && (
              <AppStudioPanel
                activeApp={activeApp}
                savedApps={savedApps}
                onSelectApp={(app) => setActiveAppId(app.id)}
                onDeleteApp={handleDeleteApp}
                onQuickCreate={(p) => sendMessage(p)}
                fullView
              />
            )}

            {view === 'chat' && (
              <>
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
                  {!activeConversation || activeConversation.messages.length === 0 ? (
                    <div className="h-full min-h-[420px] max-w-2xl mx-auto flex flex-col items-center justify-center text-center py-6">
                      <MahirinoMascot mood={mascotMood} size={96} />
                      <h2 className="mt-5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                        Meet Mahigo Spark
                      </h2>
                      <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 max-w-lg leading-relaxed [text-wrap:balance]">
                        Created by Mahigo · Powered purely by Spark 1 Native with local weights, live public search, private memory, and HTML apps.
                      </p>

                      <div className="mt-8 w-full grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                        {STARTER_PROMPTS.map((item) => (
                          <button
                            key={item.title}
                            type="button"
                            onClick={() => sendMessage(item.title)}
                            className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3.5 hover:border-blue-500/70 transition-colors cursor-pointer"
                          >
                            <div className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {item.title}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {item.subtitle}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="max-w-3xl mx-auto space-y-6 pb-4">
                      {activeConversation.messages.map((msg) => (
                        <article
                          key={msg.id}
                          className={`animate-spark-in flex ${
                            msg.role === 'user' ? 'justify-end' : 'justify-start gap-3'
                          }`}
                        >
                          {msg.role === 'assistant' && (
                            <div className="pt-0.5 shrink-0">
                              <MahirinoMascot
                                mood={msg.error ? 'sad' : msg.emotion || 'neutral'}
                                size={32}
                                animate={isStreaming && msg === activeConversation.messages[activeConversation.messages.length - 1]}
                              />
                            </div>
                          )}

                          <div
                            className={
                              msg.role === 'user'
                                ? 'max-w-[82%] sm:max-w-[74%] rounded-2xl bg-blue-600 text-white px-4 py-3 text-[15px] leading-relaxed shadow-sm'
                                : 'min-w-0 flex-1 space-y-2'
                            }
                          >
                            {msg.role === 'user' ? (
                              <>
                                {msg.attachments && msg.attachments.length > 0 && (
                                  <div className="mb-2 flex flex-wrap gap-2">
                                    {msg.attachments.map((att) => (
                                      <span
                                        key={att.id}
                                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-blue-700/60 text-xs text-blue-50"
                                      >
                                        {att.kind === 'image' ? (
                                          <ImageIcon className="w-3.5 h-3.5" />
                                        ) : att.kind === 'video' ? (
                                          <Film className="w-3.5 h-3.5" />
                                        ) : (
                                          <FileText className="w-3.5 h-3.5" />
                                        )}
                                        <span className="truncate max-w-[160px]">{att.name}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}
                                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                                {msg.memorySaved && msg.memorySaved.length > 0 && (
                                  <p className="mt-1.5 text-[11px] text-blue-100/90">
                                    Saved to Memory Vault
                                  </p>
                                )}
                              </>
                            ) : (
                              <>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="font-medium text-slate-800 dark:text-slate-200">
                                    Mahigo Spark
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{msg.engineUsed || 'Spark 1'}</span>
                                  {typeof msg.tokenCount === 'number' && msg.tokenCount > 0 && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="tabular-nums">{msg.tokenCount} tokens</span>
                                    </>
                                  )}
                                  {typeof msg.learnedTokens === 'number' && msg.learnedTokens > 0 && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="tabular-nums text-blue-600 dark:text-blue-400">
                                        +{msg.learnedTokens} learned
                                      </span>
                                    </>
                                  )}
                                </div>

                                {msg.content ? (
                                  <MarkdownRenderer
                                    content={msg.content}
                                    onPreviewHtmlApp={handlePreviewFromMarkdown}
                                  />
                                ) : !msg.error ? (
                                  <p className="text-sm text-slate-500 dark:text-slate-400 animate-pulse">
                                    Thinking...
                                  </p>
                                ) : null}

                                {msg.error && (
                                  <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200 space-y-3">
                                    <p>{msg.error.message}</p>
                                    <div className="flex flex-wrap gap-2">
                                      {msg.error.canRetry && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const prevUser = [...activeConversation.messages]
                                              .reverse()
                                              .find((m) => m.role === 'user');
                                            if (prevUser) sendMessage(prevUser.content);
                                          }}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-500 cursor-pointer"
                                        >
                                          <RotateCcw className="w-3.5 h-3.5" />
                                          Retry Online
                                        </button>
                                      )}
                                      {msg.error.suggestOffline && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            updateSettings({ engineMode: 'offline' });
                                            const prevUser = [...activeConversation.messages]
                                              .reverse()
                                              .find((m) => m.role === 'user');
                                            if (prevUser) sendMessage(prevUser.content, true);
                                          }}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-600/40 bg-white/60 dark:bg-slate-900/50 text-xs font-medium hover:border-blue-500 cursor-pointer"
                                        >
                                          <WifiOff className="w-3.5 h-3.5" />
                                          Answer Offline
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {msg.sources && msg.sources.length > 0 && (
                                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
                                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                                      Sources
                                    </div>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                                      {msg.sources.map((src) => {
                                        let host = src.url;
                                        try {
                                          host = new URL(src.url).hostname.replace(/^www\./, '');
                                        } catch {
                                          // keep raw
                                        }
                                        return (
                                          <a
                                            key={src.url}
                                            href={src.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline max-w-[260px] truncate"
                                          >
                                            <ExternalLink className="w-3 h-3 shrink-0" />
                                            <span className="truncate">{src.title || host}</span>
                                          </a>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {msg.content && (
                                  <div className="flex items-center gap-1 pt-0.5">
                                    <button
                                      type="button"
                                      onClick={() => handleCopyMessage(msg.id, msg.content)}
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                      aria-label="Copy response"
                                      title="Copy"
                                    >
                                      {copiedMsgId === msg.id ? (
                                        <Check className="w-3.5 h-3.5 text-blue-500" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => speakMessage(msg.content)}
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                      aria-label="Read response aloud"
                                      title="Read aloud"
                                    >
                                      <Volume2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleAddMemory(msg.content.replace(/```[\s\S]*?```/g, '').trim().slice(0, 220), 'fact', 'manual');
                                        setSavedMsgMemoryId(msg.id);
                                        setTimeout(() => setSavedMsgMemoryId(null), 1600);
                                      }}
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                      aria-label="Save response to Memory Vault"
                                      title="Save to memory"
                                    >
                                      {savedMsgMemoryId === msg.id ? (
                                        <Check className="w-3.5 h-3.5 text-blue-500" />
                                      ) : (
                                        <BookmarkPlus className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleFeedback(msg, 'up')}
                                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                        msg.feedback === 'up'
                                          ? 'text-blue-500 bg-blue-500/10'
                                          : 'text-slate-400 hover:text-blue-500 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                                      }`}
                                      aria-label="Reinforce response weights"
                                      title="Helpful (reinforce weights)"
                                    >
                                      <ThumbsUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleFeedback(msg, 'down')}
                                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                        msg.feedback === 'down'
                                          ? 'text-amber-500 bg-amber-500/10'
                                          : 'text-slate-400 hover:text-amber-500 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                                      }`}
                                      aria-label="Adjust response weights down"
                                      title="Not helpful (adjust weights)"
                                    >
                                      <ThumbsDown className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </article>
                      ))}
                      <div ref={scrollEndRef} />
                    </div>
                  )}
                </div>

                <ChatComposer
                  value={draft}
                  onChange={setDraft}
                  onSend={() => sendMessage()}
                  onStop={handleStopStreaming}
                  isStreaming={isStreaming}
                  attachments={attachments}
                  onAddAttachments={handleAddAttachments}
                  onRemoveAttachment={handleRemoveAttachment}
                  attachmentError={attachmentError}
                  settings={settings}
                  onUpdateSettings={updateSettings}
                  onListeningChange={setIsListening}
                />
              </>
            )}
          </main>

          {/* Optional Split App Studio Drawer in Chat View */}
          {view === 'chat' && studioDrawerOpen && (
            <div className="fixed inset-0 z-40 lg:static lg:inset-auto lg:w-[46%] lg:max-w-[640px] lg:min-w-[380px] shrink-0 bg-white dark:bg-[#0E1420] shadow-xl lg:shadow-none">
              <AppStudioPanel
                activeApp={activeApp}
                savedApps={savedApps}
                onSelectApp={(app) => setActiveAppId(app.id)}
                onDeleteApp={handleDeleteApp}
                onClose={() => setStudioDrawerOpen(false)}
                onQuickCreate={(p) => {
                  setStudioDrawerOpen(false);
                  sendMessage(p);
                }}
              />
            </div>
          )}
        </div>
      </div>

      <AccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        user={accountUser}
        authToken={authToken}
        onAuthenticated={(token, user) => {
          setAuthToken(token);
          setAccountUser(user);
          showToast(`Signed in as ${user.displayName}`);
        }}
        onSignedOut={() => {
          setAuthToken(null);
          setAccountUser(null);
          showToast('Signed out of Mahigo Account');
        }}
        onSaveWorkspace={handleSaveWorkspaceToServer}
        onLoadWorkspace={handleLoadWorkspaceFromServer}
      />

      {/* Subtle Transient Toast */}
      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg animate-spark-in"
        >
          {toastText}
        </div>
      )}
    </div>
  );
}
