import { useCallback, useEffect, useRef, useState } from "react";
import { fetchEvents } from "../api/cityApi";

const EVENTS_POLL_MS = 2500;
const MAX_LOCAL_EVENTS = 120;

/**
 * Incrementally fetches events using ?since=<lastTimestamp>.
 * Stores newest first and deduplicates safely even if server IDs reset on restart.
 */
export function useEventsLog() {
  const [events, setEvents] = useState([]);
  const lastTimestampRef = useRef(null);
  const seenKeysRef = useRef(new Set());
  const inFlightRef = useRef(false);
  const timerRef = useRef(null);
  const mountedRef = useRef(true);

  const pollEvents = useCallback(async () => {
    if (!mountedRef.current || inFlightRef.current) return;
    inFlightRef.current = true;

    try {
      const incoming = await fetchEvents(lastTimestampRef.current);
      if (!mountedRef.current || !Array.isArray(incoming) || incoming.length === 0) return;

      const fresh = [];
      let maxTs = lastTimestampRef.current ?? 0;

      for (const ev of incoming) {
        if (ev.timestamp > maxTs) maxTs = ev.timestamp;
        const key = `${ev.id}-${ev.timestamp}-${ev.message}`;
        if (!seenKeysRef.current.has(key)) {
          seenKeysRef.current.add(key);
          fresh.push({ ...ev, _key: key });
        }
      }

      if (maxTs > 0) {
        lastTimestampRef.current = maxTs;
      }

      if (fresh.length > 0) {
        // Incoming is oldest-first; reverse so newest is first
        const newestFirst = [...fresh].reverse();
        setEvents((prev) => [...newestFirst, ...prev].slice(0, MAX_LOCAL_EVENTS));
      }
    } catch {
      // Ignore transient errors (including chaos-mode 500s) and keep existing log
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(pollEvents, EVENTS_POLL_MS);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    pollEvents();
    return () => {
      mountedRef.current = false;
      clearTimeout(timerRef.current);
    };
  }, [pollEvents]);

  const refreshEventsNow = useCallback(() => {
    if (!inFlightRef.current) {
      clearTimeout(timerRef.current);
      pollEvents();
    }
  }, [pollEvents]);

  return { events, refreshEventsNow };
}
