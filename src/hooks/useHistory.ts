"use client";

import { useCallback, useEffect, useState } from "react";
import type { GenerationRecord } from "@/lib/types";

const KEY = "asset-forge:history";
const MAX = 10;

function load(): GenerationRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useHistory() {
  const [items, setItems] = useState<GenerationRecord[]>([]);

  useEffect(() => {
    setItems(load());
  }, []);

  const add = useCallback((record: Omit<GenerationRecord, "id" | "createdAt">) => {
    setItems((prev) => {
      const entry: GenerationRecord = {
        ...record,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
      };
      const next = [entry, ...prev].slice(0, MAX);
      window.localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    window.localStorage.removeItem(KEY);
    setItems([]);
  }, []);

  return { items, add, clear };
}
