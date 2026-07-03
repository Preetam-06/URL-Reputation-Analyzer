"use client";

import { useCallback, useEffect, useState } from "react";
import { HISTORY_STORAGE_KEY, MAX_HISTORY_ITEMS } from "@/lib/constants";
import type { AnalyzeResponseBody, HistoryEntry } from "@/lib/types";

function readHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function useHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setHistory(readHistory());
    setLoaded(true);
  }, []);

  const persist = useCallback((entries: HistoryEntry[]) => {
    setHistory(entries);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Storage full or unavailable — history still reflects current session state.
    }
  }, []);

  const addEntry = useCallback(
    (result: AnalyzeResponseBody) => {
      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        url: result.normalizedUrl,
        domain: result.domain,
        score: result.score,
        risk: result.risk,
        analyzedAt: result.analyzedAt
      };
      const next = [entry, ...history].slice(0, MAX_HISTORY_ITEMS);
      persist(next);
    },
    [history, persist]
  );

  const clearHistory = useCallback(() => persist([]), [persist]);

  const removeEntry = useCallback(
    (id: string) => persist(history.filter((h) => h.id !== id)),
    [history, persist]
  );

  return { history, loaded, addEntry, clearHistory, removeEntry };
}
