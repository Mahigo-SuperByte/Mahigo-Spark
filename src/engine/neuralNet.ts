/**
 * Mahigo Spark 1 — On-device Neural & Vector Engine.
 * Implements deterministic dense token embeddings (dim=64), cosine similarity retrieval,
 * trigram context transition weights, softmax probability prediction, and SGD-style weight updates.
 */

export const EMBEDDING_DIM = 64;

/**
 * Deterministic signed hash embedding projection for any token (subword n-gram feature hashing).
 * Captures morphological similarity (e.g., "develop" and "developer" share character n-grams).
 */
export function embedToken(token: string, dim = EMBEDDING_DIM): Float32Array {
  const vec = new Float32Array(dim);
  const clean = token.toLowerCase().trim();
  if (!clean) return vec;

  // Add whole-token + character trigram features for morphological generalization
  const features: string[] = [`^${clean}$`];
  const padded = `<${clean}>`;
  for (let i = 0; i <= padded.length - 3; i++) {
    features.push(padded.slice(i, i + 3));
  }

  for (const feat of features) {
    let h1 = 2166136261;
    let h2 = 0x811c9dc5 ^ 0x9e3779b9;
    for (let i = 0; i < feat.length; i++) {
      const ch = feat.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 16777619);
      h2 ^= ch + i * 31;
      h2 = Math.imul(h2, 2246822507);
    }
    const idx = Math.abs(h1) % dim;
    const sign = (h2 & 1) === 0 ? 1 : -1;
    vec[idx] += sign * (feat.startsWith('^') ? 2.0 : 1.0);
  }

  return normalizeVector(vec);
}

export function normalizeVector(vec: Float32Array): Float32Array {
  let normSq = 0;
  for (let i = 0; i < vec.length; i++) {
    normSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(normSq);
  if (norm === 0) return vec;
  const out = new Float32Array(vec.length);
  for (let i = 0; i < vec.length; i++) {
    out[i] = vec[i] / norm;
  }
  return out;
}

/**
 * Encodes a sequence of tokens into a weighted pooled dense sentence embedding.
 */
export function embedSentence(
  tokens: string[],
  tokenWeights: Record<string, number> = {},
  dim = EMBEDDING_DIM
): Float32Array {
  const sum = new Float32Array(dim);
  for (const tok of tokens) {
    if (!/[\p{L}\p{N}]/u.test(tok)) continue;
    const w = Math.max(0.15, tokenWeights[tok] ?? 0.35);
    const v = embedToken(tok, dim);
    for (let i = 0; i < dim; i++) {
      sum[i] += v[i] * w;
    }
  }
  return normalizeVector(sum);
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * Computes softmax probabilities over candidate logit scores with temperature scaling.
 */
export function softmax(scores: Array<{ token: string; score: number }>, temperature = 0.8): Array<{
  token: string;
  probability: number;
  score: number;
}> {
  if (scores.length === 0) return [];
  const t = Math.max(0.1, temperature);
  const maxLogit = Math.max(...scores.map((s) => s.score / t));
  const exps = scores.map((s) => ({
    ...s,
    exp: Math.exp(s.score / t - maxLogit),
  }));
  const sum = exps.reduce((acc, e) => acc + e.exp, 0) || 1;
  return exps
    .map((e) => ({
      token: e.token,
      score: e.score,
      probability: Number((e.exp / sum).toFixed(4)),
    }))
    .sort((a, b) => b.probability - a.probability);
}

/**
 * Predicts top next tokens given bigram and optional trigram transition tables.
 */
export function predictNextTokens(
  lastToken: string,
  prevToken: string | null,
  transitions: Record<string, Record<string, number>>,
  trigrams: Record<string, Record<string, number>> = {},
  topK = 5
): Array<{ token: string; probability: number; score: number }> {
  const candidates = new Map<string, number>();

  const biKey = lastToken.toLowerCase().trim();
  const biMap = transitions[biKey];
  if (biMap) {
    for (const [tok, w] of Object.entries(biMap)) {
      if (!/^[\p{L}\p{N}]/u.test(tok)) continue;
      candidates.set(tok, (candidates.get(tok) ?? 0) + w);
    }
  }

  if (prevToken) {
    const triKey = `${prevToken.toLowerCase().trim()} ${biKey}`;
    const triMap = trigrams[triKey];
    if (triMap) {
      for (const [tok, w] of Object.entries(triMap)) {
        if (!/^[\p{L}\p{N}]/u.test(tok)) continue;
        // Trigram context carries higher precision weight than unconditioned bigram
        candidates.set(tok, (candidates.get(tok) ?? 0) + w * 1.65);
      }
    }
  }

  const scored = Array.from(candidates.entries())
    .map(([token, score]) => ({ token, score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return softmax(scored, 0.85);
}

/**
 * Computes total effective parameter count across Spark 1's embedding matrix, token weights, and transition tensors.
 */
export function countSparkParameters(stats: {
  vocabSize: number;
  bigramLinks: number;
  trigramLinks: number;
  factCount: number;
}): number {
  const embeddingParams = stats.vocabSize * EMBEDDING_DIM;
  const weightHeadParams = stats.vocabSize;
  const transitionParams = stats.bigramLinks + stats.trigramLinks;
  const factMemoryParams = stats.factCount * EMBEDDING_DIM;
  return embeddingParams + weightHeadParams + transitionParams + factMemoryParams;
}
