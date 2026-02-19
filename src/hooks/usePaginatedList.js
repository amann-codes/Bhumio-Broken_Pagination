import { useState, useCallback, useRef, useEffect } from "react";
import { fetchPage } from "../api/mockApi";

/**
 * usePaginatedList
 *
 * Manages paginated fetching with:
 * - ID-based deduplication (no duplicates in UI)
 * - Persistent state across requests (items + seenIds)
 * - Logical end-of-list detection without total count
 *
 * End-of-list rule (logical, not heuristic):
 * - Empty response → do NOT stop; fetch next page (API may return empty before true end).
 * - Non-empty response with zero new IDs (all duplicates) → no more new data; mark exhausted.
 * - We never stop on array length (e.g. "fewer than 10") or on first empty.
 */

export function usePaginatedList() {
  const [items, setItems] = useState([]);
  const [seenIds, setSeenIds] = useState(() => new Set());
  const [nextPage, setNextPage] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isExhausted, setIsExhausted] = useState(false);
  const [error, setError] = useState(null);

  // Request ID: only the response matching the latest click updates state (avoids races).
  const requestIdRef = useRef(0);

  const loadMore = useCallback(async () => {
    if (isLoading || isExhausted) return;

    setIsLoading(true);
    setError(null);
    const thisRequestId = ++requestIdRef.current;
    const pageToFetch = nextPage;

    try {
      const { items: rawItems } = await fetchPage(pageToFetch);

      if (thisRequestId !== requestIdRef.current) return;

      const isEmpty = rawItems.length === 0;

      if (isEmpty) {
        // Do not set exhausted; spec allows "empty before true end". Try next page next time.
        setNextPage((p) => p + 1);
        setIsLoading(false);
        return;
      }

      // ID-based deduplication and end detection using latest state via updaters.
      setSeenIds((prevSeen) => {
        const next = new Set(prevSeen);
        let hasNew = false;
        rawItems.forEach((item) => {
          if (!prevSeen.has(item.id)) hasNew = true;
          next.add(item.id);
        });
        // Non-empty response with zero new IDs → no more new data; stop.
        if (rawItems.length > 0 && !hasNew) setIsExhausted(true);
        return next;
      });

      setItems((prev) => {
        const prevIdSet = new Set(prev.map((i) => i.id));
        const appended = rawItems.filter((item) => !prevIdSet.has(item.id));
        return prev.concat(appended);
      });

      setNextPage((p) => p + 1);
    } catch (err) {
      if (thisRequestId === requestIdRef.current) {
        setError(err.message || "Failed to load");
      }
    } finally {
      if (thisRequestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [nextPage, isLoading, isExhausted]);

  useEffect(() => {
    loadMore();
  }, []);

  return { items, isLoading, isExhausted, error, loadMore };
}
