"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  addCompareItem,
  buildCompareUrl,
  clearCompareItems,
  MAX_COMPARE_ITEMS,
  readCompareItems,
  removeCompareItem,
  type CompareItem,
} from "@/lib/compare/compare-store";

interface CompareContextValue {
  items: CompareItem[];
  count: number;
  maxItems: number;
  isInCompare: (slug: string) => boolean;
  canAdd: boolean;
  addItem: (item: CompareItem) => {
    added: boolean;
    reason?: "duplicate" | "full";
  };
  removeItem: (slug: string) => void;
  clearAll: () => void;
  goToCompare: () => void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [items, setItems] = useState<CompareItem[]>([]);

  useEffect(() => {
    setItems(readCompareItems());

    function handleChange() {
      setItems(readCompareItems());
    }

    window.addEventListener("pbprice-compare-change", handleChange);
    window.addEventListener("storage", handleChange);

    return () => {
      window.removeEventListener("pbprice-compare-change", handleChange);
      window.removeEventListener("storage", handleChange);
    };
  }, []);

  const isInCompare = useCallback(
    (slug: string) => items.some((item) => item.slug === slug),
    [items],
  );

  const addItem = useCallback((item: CompareItem) => {
    const result = addCompareItem(item, readCompareItems());
    setItems(result.items);
    return { added: result.added, reason: result.reason };
  }, []);

  const removeItem = useCallback((slug: string) => {
    setItems(removeCompareItem(slug, readCompareItems()));
  }, []);

  const clearAll = useCallback(() => {
    setItems(clearCompareItems());
  }, []);

  const goToCompare = useCallback(() => {
    router.push(buildCompareUrl(items.map((item) => item.slug)));
  }, [items, router]);

  const value = useMemo<CompareContextValue>(
    () => ({
      items,
      count: items.length,
      maxItems: MAX_COMPARE_ITEMS,
      isInCompare,
      canAdd: items.length < MAX_COMPARE_ITEMS,
      addItem,
      removeItem,
      clearAll,
      goToCompare,
    }),
    [items, isInCompare, addItem, removeItem, clearAll, goToCompare],
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}

export function useCompare() {
  const context = useContext(CompareContext);
  if (!context) {
    throw new Error("useCompare must be used within CompareProvider");
  }
  return context;
}

export function useCompareOptional() {
  return useContext(CompareContext);
}
