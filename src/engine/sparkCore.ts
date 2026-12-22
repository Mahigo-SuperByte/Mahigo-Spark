import type { LearnedDocumentEntry, MemoryItem, SparkCoreSnapshot, TokenSpan } from '../types';
import {
  createInitialTokenizerState,
  extractContentTokens,
  tokenize,
} from './tokenizer';
import { detectEmotion, emotionResponsePrefix } from './emotion';
import { OFFLINE_KNOWLEDGE } from './offlineKnowledge';
import { buildSparkHtmlApp, detectHtmlAppRequest } from './appBuilder';
import { cosineSimilarity, embedSentence } from './neuralNet';

export function createInitialSparkCore(): SparkCoreSnapshot {
  const { vocab, idToToken } = createInitialTokenizerState();
  const tokenFrequencies: Record<string, number> = {};
  const tokenWeights: Record<string, number> = {};
  const transitions: Record<string, Record<string, number>> = {};
  const trigrams: Record<string, Record<string, number>> = {};

  for (const entry of OFFLINE_KNOWLEDGE) {
    const content = extractContentTokens(`${entry.title} ${entry.keywords.join(' ')}`);
    for (let i = 0; i < content.length; i++) {
      const tok = content[i];
      if (vocab[tok] === undefined) {
        vocab[tok] = idToToken.length;
        idToToken.push(tok);
      }
      tokenFrequencies[tok] = (tokenFrequencies[tok] ?? 0) + 1;
      tokenWeights[tok] = Number(Math.min(1, (tokenWeights[tok] ?? 0.25) + 0.08).toFixed(4));
      if (i < content.length - 1) {
        const next = content[i + 1];
        if (!transitions[tok]) transitions[tok] = {};
        transitions[tok][next] = Number(((transitions[tok][next] ?? 0) + 0.35).toFixed(4));
      }
      if (i < content.length - 2) {
        const triKey = `${tok} ${content[i + 1]}`;
        const next2 = content[i + 2];
        if (!trigrams[triKey]) trigrams[triKey] = {};
        trigrams[triKey][next2] = Number(((trigrams[triKey][next2] ?? 0) + 0.3).toFixed(4));
      }
    }
  }

  return {
    vocab,
    idToToken,
    tokenFrequencies,
    tokenWeights,
    transitions,
    trigrams,
    learnedDocuments: [],
    learnedFacts: [
      {
        subject: 'bangladesh',
        predicate: 'is',
        object: 'a country in South Asia whose capital is Dhaka',
        updatedAt: Date.now(),
        confidence: 0.98,
      },
      {
        subject: 'nintendo',
        predicate: 'is',
        object: 'a Japanese video game developer headquartered in Kyoto',
        updatedAt: Date.now(),
        confidence: 0.98,
      },
      {
        subject: 'mahigo spark',
        predicate: 'is',
        object: 'an independent AI assistant created by Mahigo running Spark 1 with the Mahirino mascot',
        updatedAt: Date.now(),
        confidence: 1.0,
      },
    ],
    interactionCount: 0,
    positiveFeedbackCount: 0,
    negativeFeedbackCount: 0,
  };
}

/**
 * Dynamically trains Spark 1 Core weights, token frequencies, vocabulary, bigram & trigram tensors
 * using lightweight Hebbian / online SGD updates whenever the user interacts.
 */
export function trainOnText(
  core: SparkCoreSnapshot,
  text: string,
  learningRate = 0.06
): { nextCore: SparkCoreSnapshot; newTokens: string[]; tokenCount: number } {
  const cleanedText = text.replace(/```[\s\S]*?```/g, ' ').trim();
  const textToLearn = cleanedText || text;

  const vocab = { ...core.vocab };
  const idToToken = [...core.idToToken];
  const tokenFrequencies = { ...core.tokenFrequencies };
  const tokenWeights = { ...core.tokenWeights };
  const transitions: Record<string, Record<string, number>> = { ...core.transitions };
  const trigrams: Record<string, Record<string, number>> = { ...(core.trigrams ?? {}) };

  const { spans, newTokens } = tokenize(
    textToLearn,
    { vocab, idToToken },
    { growVocab: true, frequencies: tokenFrequencies, weights: tokenWeights }
  );

  const wordTokens = spans.map((s) => s.token).filter((t) => /[\p{L}\p{N}]/u.test(t));

  for (let i = 0; i < wordTokens.length; i++) {
    const tok = wordTokens[i];
    tokenFrequencies[tok] = (tokenFrequencies[tok] ?? 0) + 1;
    const currentWeight = tokenWeights[tok] ?? 0.2;
    tokenWeights[tok] = Number(Math.min(1, currentWeight + learningRate * (1 - currentWeight)).toFixed(4));

    if (i < wordTokens.length - 1) {
      const nextTok = wordTokens[i + 1];
      if (!transitions[tok]) transitions[tok] = {};
      else transitions[tok] = { ...transitions[tok] };
      const prevTrans = transitions[tok][nextTok] ?? 0;
      transitions[tok][nextTok] = Number(Math.min(10, prevTrans + learningRate * 2.5).toFixed(4));
    }

    if (i < wordTokens.length - 2) {
      const triKey = `${tok} ${wordTokens[i + 1]}`;
      const next2 = wordTokens[i + 2];
      if (!trigrams[triKey]) trigrams[triKey] = {};
      else trigrams[triKey] = { ...trigrams[triKey] };
      const prevTri = trigrams[triKey][next2] ?? 0;
      trigrams[triKey][next2] = Number(Math.min(10, prevTri + learningRate * 2.2).toFixed(4));
    }
  }

  // Learn declarative facts like "X is Y"
  const learnedFacts = [...core.learnedFacts];
  const factMatch = text
    .trim()
    .match(/^(?:remember that\s+|learn that\s+|know that\s+|fyi\s+)?([A-Za-z0-9\s'-]{2,36})\s+(is|are|means|stands for)\s+([^.!?\n]{4,140})/i);
  if (factMatch) {
    const subject = factMatch[1].trim().toLowerCase();
    const predicate = factMatch[2].trim().toLowerCase();
    const object = factMatch[3].trim();
    const invalidSubjects = new Set(['what', 'who', 'where', 'when', 'why', 'how', 'it', 'this', 'that', 'there', 'here']);
    if (!invalidSubjects.has(subject)) {
      const existingIdx = learnedFacts.findIndex((f) => f.subject === subject);
      const entry = { subject, predicate, object, updatedAt: Date.now(), confidence: 0.94 };
      if (existingIdx >= 0) learnedFacts[existingIdx] = entry;
      else learnedFacts.unshift(entry);
    }
  }

  return {
    nextCore: {
      vocab,
      idToToken,
      tokenFrequencies,
      tokenWeights,
      transitions,
      trigrams,
      learnedDocuments: core.learnedDocuments ?? [],
      learnedFacts: learnedFacts.slice(0, 120),
      interactionCount: core.interactionCount + 1,
      positiveFeedbackCount: core.positiveFeedbackCount,
      negativeFeedbackCount: core.negativeFeedbackCount,
    },
    newTokens,
    tokenCount: spans.length,
  };
}

/**
 * Stores a verified live web lookup permanently inside Spark 1's local learned documents
 * and trains its vocabulary, embeddings, and trigram weights on the summary.
 */
export function learnFromOnlineDocument(
  core: SparkCoreSnapshot,
  entry: Omit<LearnedDocumentEntry, 'learnedAt'>
): { nextCore: SparkCoreSnapshot; newTokens: string[]; tokenCount: number } {
  const trained = trainOnText(core, `${entry.title}. ${entry.summary}`, 0.045);
  const existing = trained.nextCore.learnedDocuments ?? [];
  const filtered = existing.filter((d) => d.title.toLowerCase() !== entry.title.toLowerCase());
  const nextDocs: LearnedDocumentEntry[] = [
    { ...entry, learnedAt: Date.now() },
    ...filtered,
  ].slice(0, 80);

  return {
    ...trained,
    nextCore: {
      ...trained.nextCore,
      learnedDocuments: nextDocs,
    },
  };
}

export function applyFeedbackToWeights(
  core: SparkCoreSnapshot,
  text: string,
  feedback: 'up' | 'down'
): SparkCoreSnapshot {
  const delta = feedback === 'up' ? 0.08 : -0.05;
  const tokenWeights = { ...core.tokenWeights };
  const tokens = extractContentTokens(text);

  for (const tok of tokens) {
    const cur = tokenWeights[tok] ?? 0.35;
    tokenWeights[tok] = Number(Math.max(0.05, Math.min(1, cur + delta)).toFixed(4));
  }

  return {
    ...core,
    tokenWeights,
    positiveFeedbackCount: core.positiveFeedbackCount + (feedback === 'up' ? 1 : 0),
    negativeFeedbackCount: core.negativeFeedbackCount + (feedback === 'down' ? 1 : 0),
  };
}

export function inspectTokens(text: string, core: SparkCoreSnapshot): TokenSpan[] {
  return tokenize(text, { vocab: core.vocab, idToToken: core.idToToken }, {
    growVocab: false,
    frequencies: core.tokenFrequencies,
    weights: core.tokenWeights,
  }).spans;
}

export function extractMemoriesFromPrompt(text: string): Array<{
  content: string;
  category: MemoryItem['category'];
}> {
  const trimmed = text.trim();
  const results: Array<{ content: string; category: MemoryItem['category'] }> = [];
  const lower = trimmed.toLowerCase();

  const rememberMatch = trimmed.match(/(?:please\s+)?(?:remember(?:\s+that|\s+this)?|don'?t forget(?:\s+that)?|save to memory:?|memorize(?:\s+that)?)\s+(.{3,220})/i);
  if (rememberMatch) {
    const fact = rememberMatch[1].trim().replace(/[.!?]+$/, '');
    if (fact.length >= 3) {
      results.push({ content: fact, category: inferMemoryCategory(fact) });
      return results;
    }
  }

  const nameMatch = trimmed.match(/\b(?:my name is|call me|i am called)\s+([A-Z][A-Za-z' -]{1,35})/i);
  if (nameMatch) {
    results.push({ content: `User's name is ${nameMatch[1].trim()}`, category: 'personal' });
  }

  const liveMatch = trimmed.match(/\bi\s+(?:live in|am from|come from)\s+([^.,!?\n]{2,50})/i);
  if (liveMatch) {
    results.push({ content: `User lives in / is from ${liveMatch[1].trim()}`, category: 'personal' });
  }

  const favMatch = trimmed.match(/\bmy favou?rite\s+([a-z\s]{2,24})\s+is\s+([^.,!?\n]{2,60})/i);
  if (favMatch) {
    results.push({
      content: `User's favorite ${favMatch[1].trim()} is ${favMatch[2].trim()}`,
      category: 'preference',
    });
  }

  if (/\bi am building\b|\bi'?m working on\b/i.test(lower)) {
    const projMatch = trimmed.match(/\b(?:i am building|i'?m working on)\s+([^.!?\n]{3,90})/i);
    if (projMatch) {
      results.push({ content: `User is working on ${projMatch[1].trim()}`, category: 'project' });
    }
  }

  return results;
}

function inferMemoryCategory(content: string): MemoryItem['category'] {
  const lower = content.toLowerCase();
  if (/\b(like|love|hate|prefer|favorite|favourite|theme|color|colour|music|food)\b/.test(lower)) return 'preference';
  if (/\b(name|live|born|age|birthday|from|family|friend)\b/.test(lower)) return 'personal';
  if (/\b(project|app|building|website|code|work|job|school)\b/.test(lower)) return 'project';
  if (/\b(is|are|capital|country|means|founded|located)\b/.test(lower)) return 'fact';
  return 'general';
}

export function retrieveRelevantMemories(
  prompt: string,
  memories: MemoryItem[],
  core: SparkCoreSnapshot,
  limit = 8
): MemoryItem[] {
  if (memories.length === 0) return [];
  const promptTokens = extractContentTokens(prompt);
  const queryVec = embedSentence(promptTokens, core.tokenWeights);
  const promptSet = new Set(promptTokens);

  const scored = memories.map((mem) => {
    const memTokens = extractContentTokens(mem.content);
    const memVec = embedSentence(memTokens, core.tokenWeights);
    let score = cosineSimilarity(queryVec, memVec) * 2.0 + mem.weight * 0.2;
    for (const tok of memTokens) {
      if (promptSet.has(tok)) score += 1 + (core.tokenWeights[tok] ?? 0.3);
    }
    if (mem.category === 'personal' || mem.category === 'preference') score += 0.25;
    return { mem, score };
  });

  scored.sort((a, b) => b.score - a.score || b.mem.updatedAt - a.mem.updatedAt);
  return scored.slice(0, limit).map((s) => s.mem);
}

/**
 * Semantic cosine search across Spark 1's offline knowledge + learned web documents.
 */
export function semanticKnowledgeSearch(
  query: string,
  core: SparkCoreSnapshot,
  limit = 4
): Array<{ title: string; snippet: string; similarity: number; source: string }> {
  const qTokens = extractContentTokens(query);
  if (qTokens.length === 0) return [];
  const qVec = embedSentence(qTokens, core.tokenWeights);

  const pool = [
    ...OFFLINE_KNOWLEDGE.map((k) => ({
      title: k.title,
      text: `${k.title} ${k.keywords.join(' ')} ${k.answer}`,
      snippet: k.answer.replace(/\*\*/g, '').slice(0, 140),
      source: 'Core knowledge',
    })),
    ...(core.learnedDocuments ?? []).map((d) => ({
      title: d.title,
      text: `${d.title} ${d.summary}`,
      snippet: d.summary.slice(0, 140),
      source: d.sourceName,
    })),
  ];

  return pool
    .map((item) => {
      const vec = embedSentence(extractContentTokens(item.text), core.tokenWeights);
      return {
        title: item.title,
        snippet: item.snippet,
        similarity: Number(cosineSimilarity(qVec, vec).toFixed(3)),
        source: item.source,
      };
    })
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

export function summarizeDocumentLocally(text: string, fileName = 'document'): string {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return `I received **${fileName}**, but it appears to be empty.`;

  const lines = cleaned.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const words = cleaned.split(/\s+/).filter(Boolean);
  const sentences = cleaned
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  const freq: Record<string, number> = {};
  for (const tok of extractContentTokens(cleaned)) {
    freq[tok] = (freq[tok] ?? 0) + 1;
  }

  const topKeywords = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([k]) => k);

  if (sentences.length === 0) {
    return `**Summary of ${fileName}** (${words.length} words · ${lines.length} lines)\n\nKey terms: ${topKeywords.join(', ') || 'none detected'}\n\n> ${cleaned.slice(0, 320)}`;
  }

  const scoredSentences = sentences.map((sentence, idx) => {
    const toks = extractContentTokens(sentence);
    const score = toks.reduce((acc, t) => acc + (freq[t] ?? 0), 0) / Math.max(1, Math.sqrt(toks.length));
    return { sentence, score: score + (idx === 0 ? 1.5 : 0), idx };
  });

  const best = scoredSentences
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .sort((a, b) => a.idx - b.idx)
    .map((s) => `- ${s.sentence}`);

  return `**Instant Summary of ${fileName}** (${words.length} words · ${lines.length} lines)\n\n${best.join('\n')}\n\n**Key topics:** ${topKeywords.join(', ') || 'General text'}`;
}

/**
 * Resolves a local response directly from Mahigo Spark 1's own weights, memories,
 * learned online documents, offline knowledge, math parser, and HTML app builder.
 * Returns `matched: false` if a live public search should be tried for broader factual questions.
 */
export function resolveNativeResponse(
  prompt: string,
  core: SparkCoreSnapshot,
  memories: MemoryItem[],
  savedMemoryTexts: string[],
  attachedDocument?: { name: string; textContent?: string }
): { reply: string; matched: boolean; isHtmlApp?: boolean } {
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();
  const emotion = detectEmotion(trimmed);
  const prefix = emotionResponsePrefix(emotion.cue);

  if (attachedDocument?.textContent) {
    return { reply: `${prefix}${summarizeDocumentLocally(attachedDocument.textContent, attachedDocument.name)}`, matched: true };
  }

  if (savedMemoryTexts.length > 0 && /^(?:please\s+)?(?:remember|don'?t forget|memorize|save to memory)/i.test(trimmed)) {
    return {
      reply: `${prefix}Got it — saved to your private **Memory Vault** and reinforced inside Spark 1's local neural weights:\n\n${savedMemoryTexts.map((m) => `- ${m}`).join('\n')}`,
      matched: true,
    };
  }

  if (detectHtmlAppRequest(trimmed)) {
    const app = buildSparkHtmlApp(trimmed);
    return {
      reply: `${app.summary}\n\n\`\`\`html\n${app.code}\n\`\`\``,
      matched: true,
      isHtmlApp: true,
    };
  }

  // Multilingual greetings
  if (/^(hi|hello|hey|salam|assalamu|হ্যালো|নমস্কার|hola|bonjour|hallo|namaste|नमस्ते|こんにちは|안녕|你好|مرحبا|olá|yo|good (morning|afternoon|evening))\b/i.test(lower)) {
    const userName = memories.find((m) => m.content.toLowerCase().startsWith("user's name is "));
    const namePart = userName ? ` ${userName.content.slice(15)}` : '';
    return {
      reply: `${prefix}Hey${namePart}! I'm **Mahigo Spark** running my own **Spark 1** native engine. Ask me about any topic (I learn live from public search and remember it offline), tell me anything to save in memory, attach images/videos/docs, or ask me to build an HTML app.`,
      matched: true,
    };
  }

  // Identity / why no Gemini
  if (/\b(who are you|who created you|who made you|spark 1|mahirino|mahigo spark|what model|gemini)\b/i.test(lower)) {
    const match = OFFLINE_KNOWLEDGE.find((k) => k.id === 'mahigo-spark');
    if (match) {
      return {
        reply: `${prefix}**I run directly on Mahigo Spark 1's own native engine** — zero Gemini or external LLM API calls.\n\n- **Mascot:** **Mahirino** (white **M** with blue outline and mood-reactive face)\n- **On-device architecture:** Dynamic subword tokenizer, 64-dim dense embeddings, bigram + trigram transition weights, cosine similarity memory retrieval, and Hebbian feedback learning\n- **Live knowledge:** Pulls verified real-time summaries from public Wikipedia & DuckDuckGo and trains its own local weights so it remembers them offline\n- **Honest note:** Because Spark 1 runs entirely on your device and server without giant cloud GPU clusters, it excels at factual lookup, memory, local media/document analysis, and built-in HTML apps rather than pretending to be a trillion-parameter cloud LLM.`,
        matched: true,
      };
    }
  }

  // Memory recall
  if (/\b(what do you remember|what did i tell you|my memory|what is my name|who am i|what'?s my fav)/i.test(lower)) {
    if (memories.length === 0) {
      return {
        reply: `I don't have any saved memories yet. Say something like *"Remember my favorite studio is Nintendo"* and I'll store it in your private Memory Vault.`,
        matched: true,
      };
    }
    const relevant = retrieveRelevantMemories(trimmed, memories, core, 6);
    return {
      reply: `${prefix}Here is what I remember from your private **Memory Vault**:\n\n${relevant.map((m) => `- ${m.content}`).join('\n')}`,
      matched: true,
    };
  }

  // Safe arithmetic solver
  const mathMatch = trimmed.match(/^(?:what is\s+|calculate\s+|solve\s+)?(-?\d+(?:\.\d+)?)\s*([+\-*/x×÷])\s*(-?\d+(?:\.\d+)?)\s*\??$/i);
  if (mathMatch) {
    const a = parseFloat(mathMatch[1]);
    const op = mathMatch[2].toLowerCase();
    const b = parseFloat(mathMatch[3]);
    let res: number | string = 'undefined';
    if (op === '+') res = a + b;
    else if (op === '-') res = a - b;
    else if (op === '*' || op === 'x' || op === '×') res = a * b;
    else if (op === '/' || op === '÷') res = b === 0 ? 'undefined (division by zero)' : Number((a / b).toFixed(8));
    return { reply: `${prefix}**${a} ${op} ${b} = ${res}**`, matched: true };
  }

  // Learned user declarative facts
  for (const fact of core.learnedFacts) {
    if (
      lower.includes(fact.subject) &&
      fact.subject !== 'mahigo spark' &&
      (lower.includes('what is') || lower.includes('who is') || lower.includes('tell me') || lower.trim() === fact.subject)
    ) {
      const staticMatch = OFFLINE_KNOWLEDGE.find((k) =>
        k.keywords.some((kw) => kw === fact.subject || lower.includes(kw))
      );
      if (staticMatch && fact.confidence <= 0.98) {
        return { reply: `${prefix}${staticMatch.answer}`, matched: true };
      }
      return {
        reply: `${prefix}From what Spark 1 learned: **${capitalize(fact.subject)}** ${fact.predicate} ${fact.object}.`,
        matched: true,
      };
    }
  }

  // Previously learned live web documents (instant offline recall!)
  const queryTokens = extractContentTokens(trimmed);
  const queryVec = embedSentence(queryTokens, core.tokenWeights);
  for (const doc of core.learnedDocuments ?? []) {
    const docLower = doc.title.toLowerCase();
    const directHit = lower.includes(docLower) || queryTokens.includes(docLower);
    const sim = cosineSimilarity(queryVec, embedSentence(extractContentTokens(`${doc.title} ${doc.summary}`), core.tokenWeights));
    if (directHit || sim >= 0.72) {
      return {
        reply: `${prefix}**${doc.title}** *(recalled from Spark 1's learned memory)*\n\n${doc.summary}`,
        matched: true,
      };
    }
  }

  // Score built-in offline knowledge
  let bestEntry: (typeof OFFLINE_KNOWLEDGE)[number] | null = null;
  let bestScore = 0;

  for (const entry of OFFLINE_KNOWLEDGE) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) score += kw.includes(' ') ? 3.5 : 2.2;
    }
    const titleTokens = extractContentTokens(entry.title);
    for (const tok of queryTokens) {
      if (titleTokens.includes(tok)) score += 1.5;
    }
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore >= 2.0) {
    return { reply: `${prefix}${bestEntry.answer}`, matched: true };
  }

  // Topical overlap in saved memories
  const relevantMemories = retrieveRelevantMemories(trimmed, memories, core, 2).filter((m) =>
    extractContentTokens(m.content).some((t) => queryTokens.includes(t))
  );
  if (relevantMemories.length > 0 && (lower.startsWith('do i') || lower.includes('my '))) {
    return {
      reply: `${prefix}From your **Memory Vault**:\n\n${relevantMemories.map((m) => `- ${m.content}`).join('\n')}`,
      matched: true,
    };
  }

  const learnedCount = Object.keys(core.vocab).length;
  return {
    reply: `${prefix}I don't have a verified offline entry for that topic in my local weights yet (**${learnedCount}** tokens learned).\n\nHere is what you can do right away:\n- Enable **Search** to let Spark 1 pull live verified facts from the web and train its own weights on them.\n- Teach me directly by typing \`Remember that [topic] is [fact]\`.`,
    matched: false,
  };
}

/**
 * Convenience wrapper for unit tests and pure offline mode.
 */
export function generateOfflineResponse(
  prompt: string,
  core: SparkCoreSnapshot,
  memories: MemoryItem[],
  savedMemoryTexts: string[],
  attachedDocument?: { name: string; textContent?: string }
): string {
  return resolveNativeResponse(prompt, core, memories, savedMemoryTexts, attachedDocument).reply;
}

function capitalize(str: string): string {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

export function getTopWeightedTokens(
  core: SparkCoreSnapshot,
  limit = 20
): Array<{ token: string; id: number; weight: number; frequency: number }> {
  return Object.entries(core.tokenWeights)
    .filter(([tok]) => tok.length > 1 && /^[\p{L}\p{N}]/u.test(tok))
    .map(([token, weight]) => ({
      token,
      id: core.vocab[token] ?? 1,
      weight,
      frequency: core.tokenFrequencies[token] ?? 0,
    }))
    .sort((a, b) => b.weight - a.weight || b.frequency - a.frequency)
    .slice(0, limit);
}

export function getTopTransitions(
  core: SparkCoreSnapshot,
  limit = 16
): Array<{ from: string; to: string; weight: number }> {
  const rows: Array<{ from: string; to: string; weight: number }> = [];
  for (const [from, nextMap] of Object.entries(core.transitions)) {
    if (!/^[\p{L}\p{N}]/u.test(from)) continue;
    for (const [to, weight] of Object.entries(nextMap)) {
      if (!/^[\p{L}\p{N}]/u.test(to)) continue;
      rows.push({ from, to, weight });
    }
  }
  return rows.sort((a, b) => b.weight - a.weight).slice(0, limit);
}
