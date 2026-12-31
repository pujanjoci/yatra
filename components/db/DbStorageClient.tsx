"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowClockwise,
  CheckCircle,
  Code,
  Database,
  DownloadSimple,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Table,
  Trash,
  UploadSimple,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { getLocalUsers } from "@/lib/auth/localAuth";
import { BottomSheetModal, fieldInputClass } from "@/components/ui/primitives";

interface StorageEntry {
  key: string;
  raw: string;
  bytes: number;
  kind: "array" | "object" | "string" | "number" | "boolean" | "null";
  count: number | null;
  parsed: unknown;
}

function parseEntry(key: string, raw: string): StorageEntry {
  const bytes = new Blob([raw]).size;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { key, raw, bytes, kind: "array", count: parsed.length, parsed };
    }
    if (parsed !== null && typeof parsed === "object") {
      return {
        key,
        raw,
        bytes,
        kind: "object",
        count: Object.keys(parsed as Record<string, unknown>).length,
        parsed,
      };
    }
    if (parsed === null) {
      return { key, raw, bytes, kind: "null", count: null, parsed };
    }
    return {
      key,
      raw,
      bytes,
      kind: typeof parsed as "string" | "number" | "boolean",
      count: null,
      parsed,
    };
  } catch {
    return { key, raw, bytes, kind: "string", count: null, parsed: raw };
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

const SITE_KEY_PREFIXES = ["oncenepal_", "yatra_", "yatrapath_"];

function isSiteKey(key: string): boolean {
  return SITE_KEY_PREFIXES.some((prefix) => key.startsWith(prefix));
}

function readAllEntries(showAll = false): StorageEntry[] {
  if (typeof window === "undefined") return [];
  // Ensure default customer table is initialized so it's visible right away
  getLocalUsers();
  const entries: StorageEntry[] = [];
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (!key) continue;
    if (!showAll && !isSiteKey(key)) continue;
    const raw = window.localStorage.getItem(key) ?? "";
    entries.push(parseEntry(key, raw));
  }
  return entries.sort((a, b) => a.key.localeCompare(b.key));
}

function summarizeValue(val: unknown): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "object") {
    const text = JSON.stringify(val);
    return text.length > 48 ? `${text.slice(0, 48)}…` : text;
  }
  const str = String(val);
  return str.length > 48 ? `${str.slice(0, 48)}…` : str;
}

function entryToDraft(entry: StorageEntry | null): string {
  if (!entry) return "";
  try {
    return JSON.stringify(entry.parsed, null, 2);
  } catch {
    return entry.raw;
  }
}

function DbStorageInner() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showAllLocalhost, setShowAllLocalhost] = useState(false);
  const [entries, setEntries] = useState<StorageEntry[]>(() =>
    typeof window !== "undefined" ? readAllEntries(false) : []
  );
  const [selectedKey, setSelectedKey] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return readAllEntries(false)[0]?.key ?? "";
  });
  const [viewMode, setViewMode] = useState<"table" | "json">(() => {
    if (typeof window === "undefined") return "table";
    return readAllEntries(false)[0]?.kind === "array" ? "table" : "json";
  });
  const [keySearch, setKeySearch] = useState("");
  const [rowSearch, setRowSearch] = useState("");

  const [jsonDraft, setJsonDraft] = useState(() => {
    if (typeof window === "undefined") return "";
    return entryToDraft(readAllEntries(false)[0] ?? null);
  });
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Create new table modal
  const [createKeyOpen, setCreateKeyOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyValue, setNewKeyValue] = useState("[]");

  // Row editor modal
  const [editingRowIndex, setEditingRowIndex] = useState<number | null>(null);
  const [rowDraftJson, setRowDraftJson] = useState("");
  const [rowDraftError, setRowDraftError] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const selectEntryState = useCallback((entry: StorageEntry | null) => {
    setSelectedKey(entry?.key ?? "");
    setJsonDraft(entryToDraft(entry));
    setJsonError(null);
    setViewMode(entry?.kind === "array" ? "table" : "json");
    setRowSearch("");
  }, []);

  const refresh = useCallback(
    (preferKey?: string, includeAll?: boolean) => {
      const next = readAllEntries(includeAll ?? showAllLocalhost);
      setEntries(next);
      const targetKey = preferKey ?? selectedKey;
      const found =
        (targetKey ? next.find((e) => e.key === targetKey) : undefined) ??
        next[0] ??
        null;
      selectEntryState(found);
    },
    [selectedKey, selectEntryState, showAllLocalhost]
  );

  const selectedEntry = useMemo(
    () => entries.find((e) => e.key === selectedKey) ?? null,
    [entries, selectedKey]
  );

  const filteredKeys = useMemo(() => {
    const q = keySearch.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => e.key.toLowerCase().includes(q));
  }, [entries, keySearch]);

  const totalBytes = useMemo(
    () => entries.reduce((sum, e) => sum + e.bytes, 0),
    [entries]
  );

  const tableRows = useMemo(() => {
    if (!selectedEntry || !Array.isArray(selectedEntry.parsed)) return [];
    return selectedEntry.parsed.map((item, idx) => ({ item, idx }));
  }, [selectedEntry]);

  const filteredRows = useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    if (!q) return tableRows;
    return tableRows.filter(({ item }) =>
      JSON.stringify(item).toLowerCase().includes(q)
    );
  }, [tableRows, rowSearch]);

  const columns = useMemo(() => {
    const seen = new Set<string>();
    for (const { item } of tableRows.slice(0, 40)) {
      if (item && typeof item === "object" && !Array.isArray(item)) {
        Object.keys(item as Record<string, unknown>).forEach((k) => seen.add(k));
      }
    }
    return Array.from(seen).slice(0, 7);
  }, [tableRows]);

  const saveKeyValue = (key: string, value: string) => {
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new StorageEvent("storage", { key, newValue: value }));
    refresh(key);
  };

  const handleSaveJson = () => {
    if (!selectedEntry) return;
    setJsonError(null);
    const trimmed = jsonDraft.trim();
    try {
      const parsed = JSON.parse(trimmed);
      saveKeyValue(selectedEntry.key, JSON.stringify(parsed));
      notify(`Saved changes to "${selectedEntry.key}"`);
    } catch {
      if (selectedEntry.kind === "string") {
        saveKeyValue(selectedEntry.key, jsonDraft);
        notify(`Saved raw text to "${selectedEntry.key}"`);
      } else {
        setJsonError("Invalid JSON syntax. Fix errors before saving.");
      }
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(jsonDraft);
      setJsonDraft(JSON.stringify(parsed, null, 2));
      setJsonError(null);
    } catch {
      setJsonError("Cannot format invalid JSON.");
    }
  };

  const handleDeleteKey = (key: string) => {
    if (!window.confirm(`Delete table "${key}" from localStorage?`)) return;
    window.localStorage.removeItem(key);
    window.dispatchEvent(new StorageEvent("storage", { key, newValue: null }));
    refresh();
    notify(`Deleted "${key}"`);
  };

  const handleCreateKey = (e: React.FormEvent) => {
    e.preventDefault();
    const key = newKeyName.trim();
    if (!key) return;
    saveKeyValue(key, newKeyValue.trim() || "[]");
    setCreateKeyOpen(false);
    setNewKeyName("");
    setNewKeyValue("[]");
    notify(`Created table "${key}"`);
  };

  const openRowEditor = (index: number | null) => {
    if (!selectedEntry || !Array.isArray(selectedEntry.parsed)) return;
    setEditingRowIndex(index);
    setRowDraftError(null);
    if (index === null) {
      const template: Record<string, unknown> = {};
      for (const col of columns) {
        template[col] = col === "id" ? `row_${Date.now().toString(36)}` : "";
      }
      setRowDraftJson(JSON.stringify(template, null, 2));
    } else {
      setRowDraftJson(JSON.stringify(selectedEntry.parsed[index], null, 2));
    }
  };

  const handleSaveRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry || !Array.isArray(selectedEntry.parsed)) return;
    try {
      const parsedRow = JSON.parse(rowDraftJson);
      const nextArr = [...selectedEntry.parsed];
      if (editingRowIndex === null) {
        nextArr.unshift(parsedRow);
      } else {
        nextArr[editingRowIndex] = parsedRow;
      }
      saveKeyValue(selectedEntry.key, JSON.stringify(nextArr));
      setEditingRowIndex(null);
      setRowDraftJson("");
      notify(editingRowIndex === null ? "Added new row" : "Updated row");
    } catch {
      setRowDraftError("Invalid JSON for this row.");
    }
  };

  const handleDeleteRow = (index: number) => {
    if (!selectedEntry || !Array.isArray(selectedEntry.parsed)) return;
    const nextArr = selectedEntry.parsed.filter((_, i) => i !== index);
    saveKeyValue(selectedEntry.key, JSON.stringify(nextArr));
    notify("Deleted row");
  };

  const handleExportAll = () => {
    const dump: Record<string, unknown> = {};
    for (const entry of entries) {
      dump[entry.key] = entry.parsed;
    }
    const blob = new Blob([JSON.stringify(dump, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `oncenepal-localdb-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported full database snapshot");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        notify("Import failed: expected a JSON object of key/value pairs.");
        return;
      }
      let imported = 0;
      for (const [k, v] of Object.entries(parsed)) {
        window.localStorage.setItem(k, JSON.stringify(v));
        imported += 1;
      }
      refresh();
      notify(`Imported ${imported} table(s)`);
    } catch {
      notify("Import failed: invalid JSON file.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="relative overflow-x-clip bg-canvas min-h-[calc(100dvh-4rem)] py-8 sm:py-10">
      <div
        aria-hidden="true"
        className="studio-proof studio-proof-fade pointer-events-none absolute inset-x-0 top-0 h-[260px]"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-terracotta font-medium">
              <Database size={15} weight="duotone" />
              <span>Browser localStorage Database Viewer</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-normal text-ink">
              DB Storage
            </h1>
            <p className="text-xs sm:text-sm text-ink-secondary font-mono tabular-nums">
              {entries.length} tables · {formatBytes(totalBytes)} used
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextScope = !showAllLocalhost;
                setShowAllLocalhost(nextScope);
                refresh(undefined, nextScope);
              }}
              className={`min-h-[38px] px-3 rounded-[2px] border text-xs font-medium cursor-pointer transition-colors ${
                showAllLocalhost
                  ? "border-ink bg-band text-ink"
                  : "border-line bg-surface text-ink-secondary hover:text-ink"
              }`}
            >
              {showAllLocalhost ? "All localhost keys" : "This site only"}
            </button>
            <button
              type="button"
              onClick={() => refresh()}
              className="studio-btn min-h-[38px] px-3 text-xs gap-1.5"
            >
              <ArrowClockwise size={14} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExportAll}
              className="studio-btn min-h-[38px] px-3 text-xs gap-1.5"
            >
              <DownloadSimple size={14} />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="studio-btn min-h-[38px] px-3 text-xs gap-1.5"
            >
              <UploadSimple size={14} />
              <span>Import</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => setCreateKeyOpen(true)}
              className="studio-btn-primary min-h-[38px] px-3.5 text-xs gap-1.5"
            >
              <Plus size={14} weight="bold" />
              <span>New table</span>
            </button>
          </div>
        </div>

        {toast && (
          <div
            role="status"
            className="studio-sheet px-4 py-2.5 text-xs font-medium text-ink flex items-center gap-2"
          >
            <CheckCircle size={16} weight="fill" className="text-emerald-600 dark:text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* Main Inspector Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Sidebar: Tables / Keys */}
          <aside className="lg:col-span-3 studio-sheet p-3 space-y-3">
            <div className="relative">
              <MagnifyingGlass
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="search"
                value={keySearch}
                onChange={(e) => setKeySearch(e.target.value)}
                placeholder="Filter tables..."
                className={`${fieldInputClass} pl-8 min-h-[36px] text-xs`}
              />
            </div>

            <div className="divide-y divide-line max-h-[60vh] overflow-y-auto">
              {filteredKeys.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  No matching keys found.
                </p>
              ) : (
                filteredKeys.map((entry) => {
                  const active = entry.key === selectedKey;
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => selectEntryState(entry)}
                      className={`w-full text-left px-2.5 py-2.5 flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? "bg-brand-soft/80 text-ink"
                          : "hover:bg-band/70 text-ink-secondary"
                      }`}
                    >
                      <div className="min-w-0">
                        <p
                          className={`font-mono text-xs truncate ${
                            active ? "font-semibold text-ink" : "font-medium"
                          }`}
                        >
                          {entry.key}
                        </p>
                        <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                          {entry.kind}
                          {entry.count !== null ? ` · ${entry.count}` : ""} ·{" "}
                          {formatBytes(entry.bytes)}
                        </p>
                      </div>
                      <span
                        className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                          entry.kind === "array"
                            ? "bg-brand"
                            : entry.kind === "object"
                              ? "bg-sky-500"
                              : "bg-ink-muted/50"
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Pane: Table / JSON Editor */}
          <div className="lg:col-span-9 studio-sheet studio-crop overflow-hidden">
            {!selectedEntry ? (
              <div className="p-12 text-center space-y-2">
                <p className="font-display text-xl text-ink">
                  Select a table to inspect
                </p>
                <p className="text-xs text-ink-muted">
                  Choose any localStorage key on the left or create a new table.
                </p>
              </div>
            ) : (
              <div>
                {/* Table Toolbar */}
                <div className="p-4 border-b border-line bg-band/40 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-mono text-sm font-semibold text-ink truncate">
                      {selectedEntry.key}
                    </h2>
                    <p className="text-[11px] text-ink-muted tabular-nums">
                      Type: {selectedEntry.kind}
                      {selectedEntry.count !== null
                        ? ` · ${selectedEntry.count} item(s)`
                        : ""}{" "}
                      · Size: {formatBytes(selectedEntry.bytes)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex border border-line rounded-[2px] bg-surface p-0.5">
                      {selectedEntry.kind === "array" && (
                        <button
                          type="button"
                          onClick={() => setViewMode("table")}
                          className={`min-h-[30px] px-2.5 text-xs inline-flex items-center gap-1 rounded-[2px] cursor-pointer ${
                            viewMode === "table"
                              ? "bg-ink text-canvas font-medium"
                              : "text-ink-muted hover:text-ink"
                          }`}
                        >
                          <Table size={13} />
                          <span>Table</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setViewMode("json")}
                        className={`min-h-[30px] px-2.5 text-xs inline-flex items-center gap-1 rounded-[2px] cursor-pointer ${
                          viewMode === "json"
                            ? "bg-ink text-canvas font-medium"
                            : "text-ink-muted hover:text-ink"
                        }`}
                      >
                        <Code size={13} />
                        <span>JSON</span>
                      </button>
                    </div>

                    {selectedEntry.kind === "array" && viewMode === "table" && (
                      <button
                        type="button"
                        onClick={() => openRowEditor(null)}
                        className="studio-btn-primary min-h-[34px] px-3 text-xs gap-1"
                      >
                        <Plus size={13} weight="bold" />
                        <span>Add row</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteKey(selectedEntry.key)}
                      aria-label={`Delete ${selectedEntry.key}`}
                      className="min-h-[34px] px-2.5 rounded-[2px] border border-line bg-surface hover:border-red-500/60 hover:text-red-600 text-ink-muted text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash size={14} />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </div>
                </div>

                {/* Table View */}
                {viewMode === "table" && selectedEntry.kind === "array" ? (
                  <div>
                    <div className="p-3 border-b border-line flex items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-xs">
                        <MagnifyingGlass
                          size={13}
                          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
                        />
                        <input
                          type="search"
                          value={rowSearch}
                          onChange={(e) => setRowSearch(e.target.value)}
                          placeholder="Search rows..."
                          className={`${fieldInputClass} pl-7 min-h-[34px] text-xs`}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                        {filteredRows.length} / {tableRows.length} rows
                      </span>
                    </div>

                    {filteredRows.length === 0 ? (
                      <div className="p-10 text-center text-xs text-ink-muted">
                        No rows in this table. Click &ldquo;Add row&rdquo; to insert a record.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-line bg-band/50 text-ink-secondary">
                              <th className="py-2.5 px-3 font-mono font-medium w-10">
                                #
                              </th>
                              {columns.length > 0 ? (
                                columns.map((col) => (
                                  <th
                                    key={col}
                                    className="py-2.5 px-3 font-mono font-medium whitespace-nowrap"
                                  >
                                    {col}
                                  </th>
                                ))
                              ) : (
                                <th className="py-2.5 px-3 font-mono font-medium">
                                  value
                                </th>
                              )}
                              <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {filteredRows.map(({ item, idx }) => (
                              <tr
                                key={idx}
                                className="hover:bg-band/40 transition-colors"
                              >
                                <td className="py-2.5 px-3 font-mono text-ink-muted tabular-nums">
                                  {idx}
                                </td>
                                {columns.length > 0 ? (
                                  columns.map((col) => (
                                    <td
                                      key={col}
                                      className="py-2.5 px-3 font-mono text-ink max-w-[200px] truncate"
                                    >
                                      {summarizeValue(
                                        item &&
                                          typeof item === "object" &&
                                          !Array.isArray(item)
                                          ? (item as Record<string, unknown>)[col]
                                          : ""
                                      )}
                                    </td>
                                  ))
                                ) : (
                                  <td className="py-2.5 px-3 font-mono text-ink truncate max-w-[360px]">
                                    {summarizeValue(item)}
                                  </td>
                                )}
                                <td className="py-2 px-3 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openRowEditor(idx)}
                                      aria-label={`Edit row ${idx}`}
                                      className="p-1.5 rounded-[2px] hover:bg-band text-ink-secondary hover:text-ink cursor-pointer"
                                    >
                                      <PencilSimple size={14} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRow(idx)}
                                      aria-label={`Delete row ${idx}`}
                                      className="p-1.5 rounded-[2px] hover:bg-red-50 dark:hover:bg-red-950/40 text-ink-secondary hover:text-red-600 cursor-pointer"
                                    >
                                      <Trash size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Raw JSON Editor View */
                  <div className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-ink-muted">
                        Edit raw value and click Save changes to update localStorage.
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleFormatJson}
                          className="studio-btn min-h-[34px] px-3 text-xs"
                        >
                          Format JSON
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveJson}
                          className="studio-btn-primary min-h-[34px] px-4 text-xs"
                        >
                          Save changes
                        </button>
                      </div>
                    </div>

                    {jsonError && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-red-600 dark:text-red-400 inline-flex items-center gap-1.5"
                      >
                        <WarningCircle size={15} weight="fill" />
                        <span>{jsonError}</span>
                      </p>
                    )}

                    <textarea
                      value={jsonDraft}
                      onChange={(e) => {
                        setJsonDraft(e.target.value);
                        setJsonError(null);
                      }}
                      spellCheck={false}
                      rows={18}
                      className="w-full rounded-[2px] border border-line bg-canvas p-3.5 font-mono text-xs text-ink leading-relaxed focus:border-brand focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create New Table Modal */}
      <BottomSheetModal
        open={createKeyOpen}
        onClose={() => setCreateKeyOpen(false)}
        title="New localStorage table"
        subtitle="Create a new key stored in your browser"
      >
        <form onSubmit={handleCreateKey} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="new-table-key" className="text-xs font-medium text-ink">
              Key / table name
            </label>
            <input
              id="new-table-key"
              type="text"
              required
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="oncenepal_custom_notes"
              className={`${fieldInputClass} font-mono text-xs`}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="new-table-val" className="text-xs font-medium text-ink">
              Initial JSON value
            </label>
            <textarea
              id="new-table-val"
              rows={5}
              value={newKeyValue}
              onChange={(e) => setNewKeyValue(e.target.value)}
              className="w-full rounded-[2px] border border-line bg-canvas p-3 font-mono text-xs text-ink"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateKeyOpen(false)}
              className="studio-btn min-h-[38px] px-4 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="studio-btn-primary min-h-[38px] px-4 text-xs"
            >
              Create table
            </button>
          </div>
        </form>
      </BottomSheetModal>

      {/* Edit / Add Row Modal */}
      <BottomSheetModal
        open={editingRowIndex !== null || rowDraftJson.length > 0}
        onClose={() => {
          setEditingRowIndex(null);
          setRowDraftJson("");
          setRowDraftError(null);
        }}
        title={editingRowIndex === null ? "Add row" : `Edit row #${editingRowIndex}`}
        subtitle={selectedEntry?.key}
      >
        <form onSubmit={handleSaveRow} className="space-y-4">
          <textarea
            value={rowDraftJson}
            onChange={(e) => {
              setRowDraftJson(e.target.value);
              setRowDraftError(null);
            }}
            spellCheck={false}
            rows={12}
            className="w-full rounded-[2px] border border-line bg-canvas p-3 font-mono text-xs text-ink leading-relaxed"
          />
          {rowDraftError && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {rowDraftError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingRowIndex(null);
                setRowDraftJson("");
                setRowDraftError(null);
              }}
              className="studio-btn min-h-[38px] px-4 text-xs gap-1"
            >
              <X size={13} />
              <span>Cancel</span>
            </button>
            <button
              type="submit"
              className="studio-btn-primary min-h-[38px] px-4 text-xs"
            >
              Save row
            </button>
          </div>
        </form>
      </BottomSheetModal>
    </div>
  );
}

const subscribeNoop = () => () => {};

export function DbStorageClient() {
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  if (!isClient) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 text-sm text-ink-muted">
        Loading localStorage database viewer...
      </div>
    );
  }

  return <DbStorageInner />;
}
