import { useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { MemoryItem } from '../types';

interface MemoryVaultViewProps {
  memories: MemoryItem[];
  onAddMemory: (content: string, category: MemoryItem['category']) => void;
  onUpdateMemory: (id: string, content: string, category: MemoryItem['category']) => void;
  onDeleteMemory: (id: string) => void;
  onClearAll: () => void;
}

const CATEGORIES: Array<{ value: MemoryItem['category'] | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'personal', label: 'Personal' },
  { value: 'preference', label: 'Preferences' },
  { value: 'fact', label: 'Facts' },
  { value: 'project', label: 'Projects' },
  { value: 'general', label: 'General' },
];

export function MemoryVaultView({
  memories,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearAll,
}: MemoryVaultViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MemoryItem['category'] | 'all'>('all');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryItem['category']>('fact');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [editCategory, setEditCategory] = useState<MemoryItem['category']>('fact');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = memories.filter((m) => {
    const matchesCat = categoryFilter === 'all' || m.category === categoryFilter;
    const matchesQuery =
      !search.trim() ||
      m.content.toLowerCase().includes(search.trim().toLowerCase()) ||
      m.category.toLowerCase().includes(search.trim().toLowerCase());
    return matchesCat && matchesQuery;
  });

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newContent.trim();
    if (!cleaned) return;
    onAddMemory(cleaned, newCategory);
    setNewContent('');
  };

  const startEdit = (item: MemoryItem) => {
    setEditingId(item.id);
    setEditDraft(item.content);
    setEditCategory(item.category);
  };

  const saveEdit = (id: string) => {
    const cleaned = editDraft.trim();
    if (!cleaned) return;
    onUpdateMemory(id, cleaned, editCategory);
    setEditingId(null);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Memory Vault
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Everything Spark 1 remembers is saved privately in your browser and injected only when relevant.
            </p>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums flex items-center gap-3">
            <span>{memories.length} stored</span>
            {memories.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-red-600 dark:text-red-400 hover:underline cursor-pointer"
              >
                Clear all
              </button>
            )}
            {confirmClear && (
              <span className="inline-flex items-center gap-2">
                <span className="text-slate-700 dark:text-slate-300">Erase all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </span>
            )}
          </div>
        </div>

        {/* Add Memory Form */}
        <form
          onSubmit={handleSubmitNew}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-3"
        >
          <label htmlFor="new-memory-input" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Save a new memory
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="new-memory-input"
              type="text"
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="e.g., My favorite game developer is Nintendo"
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            <select
              aria-label="Memory category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as MemoryItem['category'])}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {CATEGORIES.filter((c) => c.value !== 'all').map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!newContent.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Save Memory
            </button>
          </div>
        </form>

        {/* Search & Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memories..."
              aria-label="Search memories"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#111827] overflow-x-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategoryFilter(cat.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat.value
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Memory List */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {memories.length === 0 ? 'No memories stored yet' : 'No matching memories'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {memories.length === 0
                ? 'Tell Spark "Remember that..." during any chat, or add your first memory above.'
                : 'Try adjusting your search query or category filter.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] overflow-hidden">
            {filtered.map((item) => (
              <div key={item.id} className="px-4 py-3.5 flex items-start justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/35 transition-colors">
                {editingId === item.id ? (
                  <div className="flex-1 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      aria-label="Edit memory content"
                      className="flex-1 rounded-lg border border-blue-500 bg-slate-50 dark:bg-[#0B0F17] px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                      autoFocus
                    />
                    <select
                      aria-label="Edit memory category"
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as MemoryItem['category'])}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {CATEGORIES.filter((c) => c.value !== 'all').map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => saveEdit(item.id)}
                        className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                        aria-label="Save edited memory"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label="Cancel editing memory"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-900 dark:text-slate-100 break-words">
                        {item.content}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="capitalize">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.source === 'auto' ? 'Auto-learned' : 'Saved manually'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        aria-label={`Edit memory "${item.content.slice(0, 28)}"`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMemory(item.id)}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        aria-label={`Delete memory "${item.content.slice(0, 28)}"`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
