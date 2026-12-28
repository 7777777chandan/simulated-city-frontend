import { useCallback, useEffect, useRef, useState } from "react";
import { fetchEvents } from "../api/cityApi.js";

const EVENTS_POLL_MS = 2500;
const MAX_LOCAL_EVENTS = 200;

export function mergeEventBatch(
  prevEvents,
  incoming,
  prevMaxTs,
  seenKeys,
  maxLocalEvents = MAX_LOCAL_EVENTS
) {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return { nextEvents: prevEvents, maxTs: prevMaxTs };
  }

  const fresh = [];
  let maxTs = prevMaxTs ?? 0;

  for (const ev of incoming) {
    if (ev.timestamp > maxTs) maxTs = ev.timestamp;
    const key = `${ev.id}-${ev.timestamp}-${ev.message}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      fresh.push({ ...ev, _key: key });
    }
  }

  if (fresh.length === 0) {
    return { nextEvents: prevEvents, maxTs };
  }

  const newestFirst = [...fresh].reverse();
  return {
    nextEvents: [...newestFirst, ...prevEvents].slice(0, maxLocalEvents),
    maxTs,
  };
}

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
  const abortRef = useRef(null);
  const mountedRef = useRef(true);
  const pollRef = useRef(null);

  const pollEvents = useCallback(async () => {
    if (!mountedRef.current || inFlightRef.current) return;
    inFlightRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const incoming = await fetchEvents(lastTimestampRef.current, controller.signal);
      if (!mountedRef.current || !Array.isArray(incoming) || incoming.length === 0) return;

      let nextMaxTs = lastTimestampRef.current ?? 0;
      setEvents((prev) => {
        const merged = mergeEventBatch(prev, incoming, nextMaxTs, seenKeysRef.current);
        nextMaxTs = merged.maxTs;
        return merged.nextEvents;
      });
      if (nextMaxTs > 0) {
        lastTimestampRef.current = nextMaxTs;
      }
    } catch {
      // Ignore transient/abort errors and keep existing log
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => pollRef.current?.(), EVENTS_POLL_MS);
      }
    }
  }, []);

  useEffect(() => {
    pollRef.current = pollEvents;
  }, [pollEvents]);

  useEffect(() => {
    mountedRef.current = true;
    const initTimer = setTimeout(() => pollRef.current?.(), 0);
    return () => {
      mountedRef.current = false;
      clearTimeout(initTimer);
      clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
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
