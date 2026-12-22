import type { TokenSpan } from '../types';

export const SPECIAL_TOKENS = ['<PAD>', '<UNK>', '<BOS>', '<EOS>', '<MEM>', '<HTML>'] as const;

const BASE_VOCAB_WORDS = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on',
  'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we',
  'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their',
  'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make',
  'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people', 'into', 'year', 'your',
  'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now', 'look', 'only',
  'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work',
  'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day',
  'most', 'us', 'is', 'are', 'was', 'were', 'been', 'being', 'am', 'has', 'had', 'did',
  'mahigo', 'spark', 'mahirino', 'bangladesh', 'dhaka', 'south', 'asia', 'country', 'nintendo',
  'japan', 'japanese', 'game', 'developer', 'mario', 'zelda', 'pokemon', 'switch', 'html',
  'css', 'javascript', 'app', 'code', 'web', 'build', 'create', 'memory', 'remember', 'learn',
  'weight', 'weights', 'token', 'tokenizer', 'vocabulary', 'model', 'offline', 'online',
  'search', 'image', 'video', 'document', 'summary', 'summarize', 'voice', 'language',
  'hello', 'hi', 'hey', 'thanks', 'thank', 'help', 'please', 'why', 'where', 'explain',
  'fast', 'smart', 'honest', 'friendly', 'direct', 'dark', 'light', 'theme', 'science',
  'earth', 'space', 'water', 'energy', 'computer', 'ai', 'llm', 'neural', 'data', 'privacy',
  'happy', 'sad', 'excited', 'curious', 'stressed', 'angry', 'calm', 'love', 'great', 'awesome',
  'world', 'history', 'music', 'art', 'math', 'python', 'typescript', 'react', 'design',
];

const TOKEN_SPLIT_REGEX = /[\p{L}\p{M}]+(?:'[\p{L}\p{M}]+)?|\d+(?:\.\d+)?|[^\s\p{L}\p{M}\d]+/gu;

export interface TokenizerState {
  vocab: Record<string, number>;
  idToToken: string[];
}

export function createInitialTokenizerState(): TokenizerState {
  const vocab: Record<string, number> = {};
  const idToToken: string[] = [];

  for (const tok of [...SPECIAL_TOKENS, ...BASE_VOCAB_WORDS]) {
    if (vocab[tok] === undefined) {
      vocab[tok] = idToToken.length;
      idToToken.push(tok);
    }
  }

  return { vocab, idToToken };
}

export function normalizeToken(raw: string): string {
  return raw.toLowerCase().trim();
}

export function splitTextWithOffsets(text: string): Array<{ raw: string; normalized: string; start: number; end: number }> {
  const result: Array<{ raw: string; normalized: string; start: number; end: number }> = [];
  if (!text) return result;

  TOKEN_SPLIT_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_SPLIT_REGEX.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;
    const normalized = normalizeToken(raw);
    if (normalized) {
      result.push({ raw, normalized, start, end });
    }
  }
  return result;
}

/**
 * Splits unknown long words into subword pieces so the tokenizer handles arbitrary languages and compound terms cleanly.
 */
export function subwordSegment(normalized: string, vocab: Record<string, number>): string[] {
  if (vocab[normalized] !== undefined || normalized.length <= 6 || !/^[a-z]+$/.test(normalized)) {
    return [normalized];
  }

  const suffixes = ['tion', 'sion', 'ment', 'ness', 'able', 'ible', 'ing', 'ers', 'est', 'ful', 'less', 'ize', 'ise', 'ity', 'ed', 'er', 'ly', 'es', 's'];
  for (const suffix of suffixes) {
    if (normalized.length > suffix.length + 2 && normalized.endsWith(suffix)) {
      const stem = normalized.slice(0, -suffix.length);
      return [stem, `##${suffix}`];
    }
  }

  const pieces: string[] = [];
  const chunkSize = 4;
  for (let i = 0; i < normalized.length; i += chunkSize) {
    const chunk = normalized.slice(i, i + chunkSize);
    pieces.push(i === 0 ? chunk : `##${chunk}`);
  }
  return pieces;
}

export function tokenize(
  text: string,
  state: TokenizerState,
  options: {
    growVocab?: boolean;
    frequencies?: Record<string, number>;
    weights?: Record<string, number>;
  } = {}
): { spans: TokenSpan[]; newTokens: string[] } {
  const { growVocab = false, frequencies = {}, weights = {} } = options;
  const rawParts = splitTextWithOffsets(text);
  const spans: TokenSpan[] = [];
  const newTokens: string[] = [];

  for (const part of rawParts) {
    const pieces =
      growVocab || state.vocab[part.normalized] !== undefined
        ? [part.normalized]
        : subwordSegment(part.normalized, state.vocab);

    let cursor = part.start;
    for (const piece of pieces) {
      const cleanLen = piece.startsWith('##') ? piece.length - 2 : piece.length;
      const start = cursor;
      const end = Math.min(part.end, cursor + cleanLen);
      cursor = end;

      let id = state.vocab[piece];
      let isNew = false;

      if (id === undefined) {
        if (growVocab) {
          id = state.idToToken.length;
          state.vocab[piece] = id;
          state.idToToken.push(piece);
          newTokens.push(piece);
          isNew = true;
        } else {
          id = state.vocab['<UNK>'] ?? 1;
          isNew = true;
        }
      }

      spans.push({
        token: piece,
        id,
        start,
        end,
        weight: weights[piece] ?? (isNew ? 0.15 : 0.35),
        frequency: frequencies[piece] ?? 0,
        isNew,
      });
    }
  }

  return { spans, newTokens };
}

export function extractContentTokens(text: string): string[] {
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'into',
    'and', 'or', 'but', 'if', 'so', 'that', 'this', 'these', 'those',
    'it', 'its', 'i', 'me', 'my', 'you', 'your', 'we', 'our', 'they', 'their',
    'what', 'who', 'where', 'when', 'why', 'how', 'do', 'does', 'did',
    'can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might',
    'have', 'has', 'had', 'tell', 'about', 'please', 'explain', 'give', 'know',
  ]);

  return splitTextWithOffsets(text)
    .map((p) => p.normalized)
    .filter((tok) => tok.length > 1 && !stopWords.has(tok) && !/^[^\p{L}\p{N}]+$/u.test(tok));
}

export function detokenize(ids: number[], state: TokenizerState): string {
  const tokens = ids
    .map((id) => state.idToToken[id] ?? '<UNK>')
    .filter((t) => !SPECIAL_TOKENS.includes(t as (typeof SPECIAL_TOKENS)[number]));

  let out = '';
  for (const tok of tokens) {
    if (tok.startsWith('##')) {
      out += tok.slice(2);
    } else if (/^[.,!?;:)\]}]+$/.test(tok)) {
      out += tok;
    } else if (out.length === 0 || out.endsWith('(') || out.endsWith('[')) {
      out += tok;
    } else {
      out += ` ${tok}`;
    }
  }
  return out;
}
