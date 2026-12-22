export type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'code'; language: string; code: string; isHtmlApp: boolean }
  | { type: 'blockquote'; text: string }
  | { type: 'hr' };

export type InlineToken =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'italic'; text: string }
  | { type: 'code'; text: string }
  | { type: 'link'; text: string; url: string };

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function looksLikeHtmlApp(language: string, code: string): boolean {
  const lang = language.toLowerCase().trim();
  const hasHtmlStructure = /<!doctype\s+html|<html[\s>]|<body[\s>]|<div[\s>]/i.test(code);
  if (lang === 'html' || lang === 'htm') return true;
  return hasHtmlStructure && (/<script[\s>]|<style[\s>]|<button[\s>]|<canvas[\s>]/i.test(code));
}

export function parseMarkdownBlocks(input: string): MarkdownBlock[] {
  const lines = input.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fenceMatch = line.match(/^```([a-zA-Z0-9_-]*)\s*$/);
    if (fenceMatch) {
      const language = fenceMatch[1] || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const code = codeLines.join('\n');
      blocks.push({
        type: 'code',
        language,
        code,
        isHtmlApp: looksLikeHtmlApp(language, code),
      });
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    if (/^[-*_]{3,}\s*$/.test(line.trim())) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    if (line.trim().startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.join(' ') });
      continue;
    }

    // Unordered list
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith('> ')
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join('\n') });
  }

  return blocks;
}

export function parseInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(\[[^\]]+\]\((https?:\/\/[^\s)]+)\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', text: text.slice(lastIndex, match.index) });
    }
    const seg = match[0];
    if (seg.startsWith('[') && match[2]) {
      const labelEnd = seg.indexOf(']');
      const label = seg.slice(1, labelEnd);
      if (isSafeHttpUrl(match[2])) {
        tokens.push({ type: 'link', text: label, url: match[2] });
      } else {
        tokens.push({ type: 'text', text: label });
      }
    } else if (seg.startsWith('**') && seg.endsWith('**')) {
      tokens.push({ type: 'bold', text: seg.slice(2, -2) });
    } else if (seg.startsWith('`') && seg.endsWith('`')) {
      tokens.push({ type: 'code', text: seg.slice(1, -1) });
    } else if (seg.startsWith('*') && seg.endsWith('*')) {
      tokens.push({ type: 'italic', text: seg.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', text: seg });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', text: text.slice(lastIndex) });
  }

  return tokens;
}

export function extractHtmlAppsFromText(text: string, fallbackTitle = 'Spark App'): Array<{ title: string; code: string }> {
  const blocks = parseMarkdownBlocks(text);
  const apps: Array<{ title: string; code: string }> = [];
  for (const b of blocks) {
    if (b.type === 'code' && b.isHtmlApp) {
      const titleMatch = b.code.match(/<title[^>]*>([^<]{1,60})<\/title>/i);
      const title = titleMatch ? titleMatch[1].trim() : fallbackTitle;
      apps.push({ title, code: b.code });
    }
  }
  return apps;
}
