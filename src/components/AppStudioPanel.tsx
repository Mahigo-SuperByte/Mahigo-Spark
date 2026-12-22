import { useState } from 'react';
import { Check, Code2, Copy, Download, Eye, RotateCw, Trash2, X } from 'lucide-react';
import type { GeneratedHtmlApp } from '../types';

interface AppStudioPanelProps {
  activeApp: GeneratedHtmlApp | null;
  savedApps: GeneratedHtmlApp[];
  onSelectApp: (app: GeneratedHtmlApp) => void;
  onDeleteApp: (id: string) => void;
  onClose?: () => void;
  onQuickCreate: (prompt: string) => void;
  fullView?: boolean;
}

export function AppStudioPanel({
  activeApp,
  savedApps,
  onSelectApp,
  onDeleteApp,
  onClose,
  onQuickCreate,
  fullView = false,
}: AppStudioPanelProps) {
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [refreshKey, setRefreshKey] = useState(0);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!activeApp) return;
    try {
      await navigator.clipboard.writeText(activeApp.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = () => {
    if (!activeApp) return;
    const safeName = activeApp.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'spark-app';
    const blob = new Blob([activeApp.code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`flex flex-col h-full bg-white dark:bg-[#0E1420] ${
        fullView ? 'flex-1' : 'border-l border-slate-200 dark:border-slate-800 w-full'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
              {activeApp ? activeApp.title : 'HTML App Studio'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Sandboxed preview
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="sm:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              aria-label="Close App Studio"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          {activeApp && (
            <>
              <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setTab('preview')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'preview'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setTab('code')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'code'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  HTML
                </button>
              </div>
              <button
                type="button"
                onClick={() => setRefreshKey((k) => k + 1)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Reload HTML app preview"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Copy HTML app source code"
              >
                {copied ? <Check className="w-4 h-4 text-blue-500" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close App Studio"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Saved Apps Switcher */}
      {savedApps.length > 0 && (
        <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto shrink-0">
          {savedApps.map((app) => (
            <div key={app.id} className="inline-flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onSelectApp(app)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeApp?.id === app.id
                    ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {app.title}
              </button>
              <button
                type="button"
                onClick={() => onDeleteApp(app.id)}
                aria-label={`Delete app ${app.title}`}
                className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 min-h-0 relative">
        {activeApp ? (
          tab === 'preview' ? (
            <iframe
              key={`${activeApp.id}-${refreshKey}`}
              title={`Preview of ${activeApp.title}`}
              srcDoc={activeApp.code}
              sandbox="allow-scripts"
              className="w-full h-full border-0 bg-[#0B0F17]"
            />
          ) : (
            <pre className="w-full h-full overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200 bg-[#090D14]">
              <code>{activeApp.code}</code>
            </pre>
          )
        ) : (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center">
            <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Create an HTML App with Spark 1
            </h4>
            <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Ask Spark 1 to build any single-file HTML app — calculators, timers, games, flashcards, or tools — and run it live right here.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {[
                { label: 'Build a calculator', prompt: 'Create a modern HTML calculator app' },
                { label: 'Build a focus timer', prompt: 'Create a clean HTML focus timer app' },
                { label: 'Build a task tracker', prompt: 'Create a simple HTML todo task tracker app' },
              ].map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => onQuickCreate(s.prompt)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#111827] text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
