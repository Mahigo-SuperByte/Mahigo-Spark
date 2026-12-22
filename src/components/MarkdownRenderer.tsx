import { useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import { parseInlineMarkdown, parseMarkdownBlocks } from '../engine/markdown';

interface MarkdownRendererProps {
  content: string;
  onPreviewHtmlApp?: (code: string, title: string) => void;
}

function renderInline(text: string) {
  const tokens = parseInlineMarkdown(text);
  return tokens.map((tok, idx) => {
    switch (tok.type) {
      case 'bold':
        return (
          <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-50">
            {tok.text}
          </strong>
        );
      case 'italic':
        return (
          <em key={idx} className="italic">
            {tok.text}
          </em>
        );
      case 'code':
        return (
          <code
            key={idx}
            className="font-mono text-[0.875em] px-1.5 py-0.5 rounded bg-slate-200/75 text-blue-700 dark:bg-slate-800 dark:text-blue-300"
          >
            {tok.text}
          </code>
        );
      case 'link':
        return (
          <a
            key={idx}
            href={tok.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline decoration-blue-400/50 underline-offset-2 hover:decoration-blue-500 transition-colors"
          >
            {tok.text}
          </a>
        );
      default:
        return <span key={idx}>{tok.text}</span>;
    }
  });
}

function CodeBlock({
  language,
  code,
  isHtmlApp,
  onPreviewHtmlApp,
}: {
  language: string;
  code: string;
  isHtmlApp: boolean;
  onPreviewHtmlApp?: (code: string, title: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const titleMatch = code.match(/<title[^>]*>([^<]{1,60})<\/title>/i);
  const appTitle = titleMatch ? titleMatch[1].trim() : 'Spark HTML App';

  return (
    <div className="my-3 w-full max-w-full min-w-0 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-[#090D14]">
      <div className="flex items-center justify-between gap-3 px-4 py-2 bg-slate-800/90 dark:bg-slate-900/90 border-b border-slate-700/70 dark:border-slate-800">
        <span className="font-mono text-xs text-slate-300 truncate min-w-0">
          {language || 'code'}
          {isHtmlApp ? ` · ${appTitle}` : ''}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {isHtmlApp && onPreviewHtmlApp && (
            <button
              type="button"
              onClick={() => onPreviewHtmlApp(code, appTitle)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3 h-3 fill-current" />
              Preview App
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-300 hover:text-white rounded-md hover:bg-slate-700/60 transition-colors cursor-pointer whitespace-nowrap"
            aria-label={`Copy ${language || 'code'} snippet`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-blue-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <pre className="p-4 max-h-[320px] overflow-auto text-[13px] leading-relaxed font-mono text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content, onPreviewHtmlApp }: MarkdownRendererProps) {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="space-y-2.5 text-[15px] leading-[1.68] text-slate-700 dark:text-slate-200 max-w-[72ch]">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'heading': {
            const Tag = block.level === 1 ? 'h3' : block.level === 2 ? 'h4' : 'h5';
            const cls =
              block.level === 1
                ? 'font-display text-lg font-semibold text-slate-900 dark:text-white pt-2'
                : 'font-display text-base font-semibold text-slate-900 dark:text-white pt-1.5';
            return (
              <Tag key={idx} className={cls}>
                {renderInline(block.text)}
              </Tag>
            );
          }
          case 'paragraph':
            return (
              <p key={idx} className="whitespace-pre-wrap break-words">
                {renderInline(block.text)}
              </p>
            );
          case 'list':
            if (block.ordered) {
              return (
                <ol key={idx} className="list-decimal pl-5 space-y-1.5 marker:text-blue-500">
                  {block.items.map((item, i) => (
                    <li key={i} className="pl-1">
                      {renderInline(item)}
                    </li>
                  ))}
                </ol>
              );
            }
            return (
              <ul key={idx} className="list-disc pl-5 space-y-1.5 marker:text-blue-500">
                {block.items.map((item, i) => (
                  <li key={i} className="pl-1">
                    {renderInline(item)}
                  </li>
                ))}
              </ul>
            );
          case 'blockquote':
            return (
              <blockquote
                key={idx}
                className="px-4 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 text-slate-700 dark:text-slate-300 text-sm"
              >
                {renderInline(block.text)}
              </blockquote>
            );
          case 'hr':
            return <hr key={idx} className="my-4 border-slate-200 dark:border-slate-800" />;
          case 'code':
            return (
              <CodeBlock
                key={idx}
                language={block.language}
                code={block.code}
                isHtmlApp={block.isHtmlApp}
                onPreviewHtmlApp={onPreviewHtmlApp}
              />
            );
        }
      })}
    </div>
  );
}
