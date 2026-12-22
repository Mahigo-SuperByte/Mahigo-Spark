import { useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, Search, Upload } from 'lucide-react';
import type { SparkCoreSnapshot } from '../types';
import {
  getTopTransitions,
  getTopWeightedTokens,
  inspectTokens,
  semanticKnowledgeSearch,
} from '../engine/sparkCore';
import {
  countSparkParameters,
  EMBEDDING_DIM,
  predictNextTokens,
} from '../engine/neuralNet';

interface ModelStudioViewProps {
  sparkCore: SparkCoreSnapshot;
  onExportBrain: () => void;
  onImportBrain: (jsonText: string) => boolean;
  onResetBrain: () => void;
}

export function ModelStudioView({
  sparkCore,
  onExportBrain,
  onImportBrain,
  onResetBrain,
}: ModelStudioViewProps) {
  const [sampleText, setSampleText] = useState('Bangladesh is in South Asia and Nintendo is a Japanese game developer.');
  const [vocabQuery, setVocabQuery] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tokens = useMemo(() => inspectTokens(sampleText, sparkCore), [sampleText, sparkCore]);

  const wordTokens = useMemo(
    () => tokens.map((t) => t.token).filter((t) => /^[\p{L}\p{N}]/u.test(t)),
    [tokens]
  );

  const nextTokenPredictions = useMemo(() => {
    if (wordTokens.length === 0) return [];
    const last = wordTokens[wordTokens.length - 1];
    const prev = wordTokens.length > 1 ? wordTokens[wordTokens.length - 2] : null;
    return predictNextTokens(last, prev, sparkCore.transitions, sparkCore.trigrams ?? {}, 5);
  }, [wordTokens, sparkCore.transitions, sparkCore.trigrams]);

  const semanticMatches = useMemo(
    () => semanticKnowledgeSearch(sampleText, sparkCore, 4),
    [sampleText, sparkCore]
  );

  const topTokens = useMemo(() => getTopWeightedTokens(sparkCore, 60), [sparkCore]);
  const filteredVocab = useMemo(() => {
    const q = vocabQuery.trim().toLowerCase();
    if (!q) return topTokens.slice(0, 24);
    return sparkCore.idToToken
      .map((token, id) => ({
        token,
        id,
        weight: sparkCore.tokenWeights[token] ?? 0.2,
        frequency: sparkCore.tokenFrequencies[token] ?? 0,
      }))
      .filter((row) => row.token.includes(q))
      .slice(0, 24);
  }, [vocabQuery, sparkCore, topTokens]);

  const transitions = useMemo(() => getTopTransitions(sparkCore, 12), [sparkCore]);
  const maxTransitionWeight = Math.max(1, ...transitions.map((t) => t.weight));
  const bigramCount = useMemo(
    () => Object.values(sparkCore.transitions).reduce((acc, m) => acc + Object.keys(m).length, 0),
    [sparkCore.transitions]
  );
  const trigramCount = useMemo(
    () => Object.values(sparkCore.trigrams ?? {}).reduce((acc, m) => acc + Object.keys(m).length, 0),
    [sparkCore.trigrams]
  );
  const totalParams = useMemo(
    () =>
      countSparkParameters({
        vocabSize: sparkCore.idToToken.length,
        bigramLinks: bigramCount,
        trigramLinks: trigramCount,
        factCount: sparkCore.learnedFacts.length + (sparkCore.learnedDocuments?.length ?? 0),
      }),
    [sparkCore, bigramCount, trigramCount]
  );

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const ok = onImportBrain(text);
      setImportStatus(ok ? 'Imported brain weights and memories successfully.' : 'Invalid brain export file.');
    } catch {
      setImportStatus('Could not read the selected file.');
    }
    e.target.value = '';
    setTimeout(() => setImportStatus(null), 4000);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Spark 1 Native Core
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              100% custom on-device tokenizer, {EMBEDDING_DIM}-dim embeddings, trigram+bigram weights, and live web-learned knowledge. Zero external LLMs.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={onExportBrain}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-200 hover:border-blue-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export Brain
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-200 hover:border-blue-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Brain
            </button>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onResetBrain();
                    setConfirmReset(false);
                  }}
                  className="font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </span>
            )}
          </div>
        </div>

        {importStatus && <p className="text-sm text-blue-600 dark:text-blue-400">{importStatus}</p>}

        {/* Real Neural Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Active parameters</div>
            <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {totalParams.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Vocabulary size</div>
            <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {sparkCore.idToToken.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Bigram + trigram links</div>
            <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {(bigramCount + trigramCount).toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Web docs learned</div>
            <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {sparkCore.learnedDocuments?.length ?? 0}
            </div>
          </div>
        </div>

        {/* Live Tokenizer, Softmax Next-Token & Semantic Embeddings */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Interactive Tokenizer & Neural Inspector
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Inspect live token IDs, softmax next-token predictions, and {EMBEDDING_DIM}-dim cosine similarity.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {tokens.length} tokens · {sampleText.length} chars
            </span>
          </div>

          <textarea
            aria-label="Text to tokenize"
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 resize-none"
          />

          <div className="flex flex-wrap gap-1.5">
            {tokens.map((t, i) => (
              <span
                key={`${t.id}-${i}`}
                title={`Weight: ${t.weight.toFixed(2)} · Seen: ${t.frequency}×`}
                className={`inline-flex items-baseline gap-1.5 px-2 py-1 rounded-md font-mono text-xs border ${
                  t.isNew
                    ? 'border-blue-400/50 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200'
                }`}
              >
                <span>{t.token}</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">#{t.id}</span>
              </span>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Softmax next-token predictions
              </div>
              {nextTokenPredictions.length === 0 ? (
                <p className="text-xs text-slate-500">No trained transition after the last token yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {nextTokenPredictions.map((p) => (
                    <div key={p.token} className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-800 dark:text-slate-200">{p.token}</span>
                      <span className="tabular-nums text-blue-600 dark:text-blue-400">
                        {(p.probability * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Semantic embedding matches (cosine)
              </div>
              <div className="space-y-1.5">
                {semanticMatches.map((m) => (
                  <div key={m.title} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-800 dark:text-slate-200 truncate">
                      {m.title} <span className="text-slate-400">· {m.source}</span>
                    </span>
                    <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400 shrink-0">
                      {m.similarity.toFixed(3)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Vocabulary Table & Transition Weights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Learned Vocabulary
              </h3>
              <div className="relative w-44">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={vocabQuery}
                  onChange={(e) => setVocabQuery(e.target.value)}
                  placeholder="Filter token..."
                  aria-label="Filter vocabulary tokens"
                  className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] pl-8 pr-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Token</th>
                    <th className="py-2.5 px-3 font-medium text-right">ID</th>
                    <th className="py-2.5 px-3 font-medium text-right">Seen</th>
                    <th className="py-2.5 px-4 font-medium text-right">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono">
                  {filteredVocab.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="py-2 px-4 text-slate-900 dark:text-slate-100 truncate max-w-[160px]">
                        {row.token}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums text-slate-500 dark:text-slate-400">
                        {row.id}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums text-slate-600 dark:text-slate-300">
                        {row.frequency}
                      </td>
                      <td className="py-2 px-4 text-right tabular-nums text-blue-600 dark:text-blue-400">
                        {row.weight.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Top Context Weights
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Bigram transition strengths reinforced during your chats and live searches.
              </p>
            </div>
            <div className="p-4 space-y-3">
              {transitions.map((tr) => (
                <div key={`${tr.from}->${tr.to}`} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-800 dark:text-slate-200">
                      {tr.from} <span className="text-slate-400">→</span> {tr.to}
                    </span>
                    <span className="tabular-nums text-blue-600 dark:text-blue-400">
                      {tr.weight.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${Math.min(100, (tr.weight / maxTransitionWeight) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Learned Facts */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Learned Knowledge & Declarative Facts
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3">
            Direct facts and live web summaries Spark 1 has internalized for instant offline recall.
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {sparkCore.learnedFacts.slice(0, 8).map((f) => (
              <div key={f.subject} className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <p className="text-slate-700 dark:text-slate-200">
                  <span className="font-semibold capitalize text-slate-900 dark:text-white">{f.subject}</span>{' '}
                  {f.predicate} {f.object}
                </p>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  conf {f.confidence.toFixed(2)}
                </span>
              </div>
            ))}
            {(sparkCore.learnedDocuments ?? []).slice(0, 6).map((d) => (
              <div key={d.title} className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <p className="text-slate-700 dark:text-slate-200 truncate max-w-2xl">
                  <span className="font-semibold text-slate-900 dark:text-white">{d.title}:</span>{' '}
                  {d.summary.slice(0, 120)}...
                </p>
                <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                  {d.sourceName}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
