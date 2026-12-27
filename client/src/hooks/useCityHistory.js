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
  const mountedRef = useRef(true);

  const pollHistory = useCallback(async () => {
    if (!mountedRef.current || inFlightRef.current) return;
    inFlightRef.current = true;

    try {
      const data = await fetchHistory(limit);
      if (mountedRef.current && Array.isArray(data)) {
        setHistory(data);
      }
    } catch {
      // Keep last known history on transient/chaos errors
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(pollHistory, HISTORY_POLL_MS);
      }
    }
  }, [limit]);

  useEffect(() => {
    mountedRef.current = true;
    pollHistory();
    return () => {
      mountedRef.current = false;
      clearTimeout(timerRef.current);
    };
  }, [pollHistory]);

  return { history };
}
