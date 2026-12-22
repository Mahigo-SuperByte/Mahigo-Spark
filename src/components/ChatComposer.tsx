import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  FileText,
  Film,
  Globe,
  Image as ImageIcon,
  Mic,
  MicOff,
  Paperclip,
  Square,
  X,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  type AppSettings,
  type AttachmentItem,
} from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface ChatComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isStreaming: boolean;
  attachments: AttachmentItem[];
  onAddAttachments: (files: FileList | File[]) => void;
  onRemoveAttachment: (id: string) => void;
  attachmentError: string | null;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onListeningChange?: (listening: boolean) => void;
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  attachmentError,
  settings,
  onUpdateSettings,
  onListeningChange,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Auto-resize textarea smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  useEffect(() => {
    onListeningChange?.(isListening);
  }, [isListening, onListeningChange]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const toggleVoice = () => {
    setVoiceNotice(null);
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNotice('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    try {
      const rec = new SpeechRec();
      const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === settings.language);
      rec.lang = langObj?.speechLang || navigator.language || 'en-US';
      rec.interimResults = true;
      rec.continuous = false;

      const baseText = value.trim();
      rec.onresult = (event) => {
        let finalStr = '';
        let interimStr = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript || '';
          if (res.isFinal) finalStr += text;
          else interimStr += text;
        }
        const combined = `${baseText ? `${baseText} ` : ''}${finalStr || interimStr}`.trim();
        onChange(combined);
      };

      rec.onerror = (ev) => {
        setIsListening(false);
        if (ev?.error === 'not-allowed') {
          setVoiceNotice('Microphone permission denied. Allow mic access in your browser to use voice input.');
        } else if (ev?.error && ev.error !== 'no-speech') {
          setVoiceNotice(`Voice input stopped (${ev.error}).`);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNotice('Could not start voice input. Check microphone permissions.');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && (value.trim() || attachments.length > 0)) {
        onSend();
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      onAddAttachments(e.dataTransfer.files);
    }
  };

  const canSend = Boolean(value.trim() || attachments.length > 0);

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 pb-3 sm:pb-5 pt-2 shrink-0">
      {(attachmentError || voiceNotice) && (
        <div className="mb-2 px-3 py-2 rounded-lg text-xs bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2">
          <span>{attachmentError || voiceNotice}</span>
          {voiceNotice && (
            <button
              type="button"
              onClick={() => setVoiceNotice(null)}
              aria-label="Dismiss voice notice"
              className="text-amber-600 dark:text-amber-300 hover:opacity-75 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border bg-white dark:bg-[#131A29] transition-colors shadow-sm ${
          isDragging
            ? 'border-blue-500 ring-2 ring-blue-500/20'
            : 'border-slate-300/90 dark:border-slate-700/80 focus-within:border-blue-500/80'
        }`}
      >
        {/* Attached Files Preview */}
        {attachments.length > 0 && (
          <div className="px-3.5 pt-3 flex flex-wrap gap-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 text-xs max-w-[230px]"
              >
                {att.kind === 'image' && att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    className="w-7 h-7 rounded object-cover shrink-0"
                  />
                ) : att.kind === 'image' ? (
                  <ImageIcon className="w-4 h-4 text-blue-500 shrink-0" />
                ) : att.kind === 'video' ? (
                  <Film className="w-4 h-4 text-blue-500 shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                )}
                <span className="truncate text-slate-800 dark:text-slate-200 font-medium">
                  {att.name}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label={`Remove attachment ${att.name}`}
                  className="text-slate-400 hover:text-red-500 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Message Input */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            settings.engineMode === 'offline'
              ? 'Ask Spark 1 offline...'
              : 'Ask Spark 1 anything...'
          }
          aria-label="Message Mahigo Spark"
          className="w-full min-h-[44px] bg-transparent px-4 pt-3.5 pb-2 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none resize-none max-h-[180px]"
        />

        {/* Composer Action Toolbar */}
        <div className="px-2.5 pb-2.5 pt-1 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,application/pdf,.txt,.md,.csv,.json,.html,.css,.js,.ts,.tsx,.py"
              onChange={(e) => {
                if (e.target.files?.length) onAddAttachments(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Attach image, video, or document"
              title="Attach image, video, or document"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleVoice}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-pointer ${
                isListening
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
              title={isListening ? 'Stop listening' : 'Voice input'}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <select
              aria-label="Language"
              value={settings.language}
              onChange={(e) => onUpdateSettings({ language: e.target.value })}
              className="h-8 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/60 px-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel}
                </option>
              ))}
            </select>

            {settings.engineMode === 'native' && (
              <button
                type="button"
                onClick={() => onUpdateSettings({ webSearch: !settings.webSearch })}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  settings.webSearch
                    ? 'bg-blue-600/12 text-blue-600 dark:text-blue-400 border border-blue-500/30'
                    : 'text-slate-600 dark:text-slate-400 border border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                aria-pressed={settings.webSearch}
                title="Search Wikipedia & DuckDuckGo live and teach Spark 1"
              >
                <Globe className="w-3.5 h-3.5" />
                Live Search
              </button>
            )}
          </div>

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer shrink-0"
              aria-label="Stop generating"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSend}
              disabled={!canSend}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label="Send message"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>

      <p className="mt-2 text-center text-[11px] text-slate-500 dark:text-slate-500">
        {settings.engineMode === 'offline'
          ? 'Offline mode active · Running locally on Spark 1 Core with zero network requests.'
          : 'Memories and learned weights stay stored locally in your browser.'}
      </p>
    </div>
  );
}
