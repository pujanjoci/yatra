"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const queryCache = new Map<string, unknown>();

export function getCachedQueryData<T>(key: string): T | undefined {
  return queryCache.get(key) as T | undefined;
}

export function setCachedQueryData<T>(key: string, data: T): void {
  queryCache.set(key, data);
}

export interface UseApiQueryOptions<T> {
  enabled?: boolean;
  initialData?: T;
  keepPreviousData?: boolean;
  cacheKey?: string;
}

export interface UseApiQueryResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => Promise<void>;
}

export function useApiQuery<T>(
  key: string | null,
  fetcher: (signal: AbortSignal) => Promise<T>,
  options?: UseApiQueryOptions<T>
): UseApiQueryResult<T> {
  const enabled = options?.enabled ?? true;
  const keepPreviousData = options?.keepPreviousData ?? true;
  const cacheKey = options?.cacheKey ?? key ?? "";

  const [data, setData] = useState<T | undefined>(() => {
    if (cacheKey && queryCache.has(cacheKey)) {
      return queryCache.get(cacheKey) as T;
    }
    return options?.initialData;
  });
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (!enabled || !key) return false;
    if (options?.initialData !== undefined) return false;
    return !(cacheKey && queryCache.has(cacheKey));
  });

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const executeFetch = useCallback(
    async (signal: AbortSignal) => {
      if (!key || !enabled) return;
      try {
        const result = await fetcherRef.current(signal);
        if (signal.aborted) return;
        if (cacheKey) {
          queryCache.set(cacheKey, result);
        }
        setError(null);
        setData(result);
        setIsLoading(false);
      } catch (err) {
        if (signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err : new Error("Request failed"));
        setIsLoading(false);
      }
    },
    [key, enabled, cacheKey]
  );

  useEffect(() => {
    if (!key || !enabled) return;
    const controller = new AbortController();
    const hasCached = Boolean(cacheKey && queryCache.has(cacheKey));
    const timer = Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      if (!keepPreviousData && !hasCached) {
        setData(undefined);
      }
      if (!hasCached) {
        setIsLoading(true);
      }
      setError(null);
      return executeFetch(controller.signal);
    });
    void timer;
    return () => controller.abort();
  }, [key, enabled, keepPreviousData, cacheKey, executeFetch]);

  const refetch = useCallback(async () => {
    const controller = new AbortController();
    await executeFetch(controller.signal);
  }, [executeFetch]);

  return { data, error, isLoading, refetch };
}
