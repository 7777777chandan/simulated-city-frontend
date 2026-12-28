import { useCallback, useEffect, useRef, useState } from "react";
import { fetchHistory } from "../api/cityApi";

const HISTORY_POLL_MS = 4000;

/**
 * Polls /api/city/history?limit=100 for trend charts without overlapping requests.
 */
export function useCityHistory(limit = 100) {
  const [history, setHistory] = useState([]);
  const inFlightRef = useRef(false);
  const timerRef = useRef(null);
  const abortRef = useRef(null);
  const mountedRef = useRef(true);
  const pollRef = useRef(null);

  const pollHistory = useCallback(async () => {
    if (!mountedRef.current || inFlightRef.current) return;
    inFlightRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await fetchHistory(limit, controller.signal);
      if (mountedRef.current && Array.isArray(data)) {
        setHistory(data);
      }
    } catch {
      // Keep last known history on transient/chaos errors
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => pollRef.current?.(), HISTORY_POLL_MS);
      }
    }
  }, [limit]);

  useEffect(() => {
    pollRef.current = pollHistory;
  }, [pollHistory]);

  useEffect(() => {
    mountedRef.current = true;
    const initTimer = setTimeout(() => pollRef.current?.(), 0);
    return () => {
      mountedRef.current = false;
      clearTimeout(initTimer);
      clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [pollHistory]);

  return { history };
}
