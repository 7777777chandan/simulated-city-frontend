import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCity } from "../api/cityApi.js";

const POLL_INTERVAL_MS = 2000;
const WAKEUP_DELAY_MS = 4000;
const FAILURES_BEFORE_LOST = 2;

export function evaluatePollingAttempt({
  prevFailures,
  hasLoadedOnce,
  succeeded,
  failuresBeforeLost = FAILURES_BEFORE_LOST,
}) {
  if (succeeded) {
    return { consecutiveFailures: 0, isConnectionLost: false };
  }
  const nextFailures = prevFailures + 1;
  return {
    consecutiveFailures: nextFailures,
    isConnectionLost: Boolean(hasLoadedOnce && nextFailures >= failuresBeforeLost),
  };
}

/**
 * Polls /api/city every 2s without overlapping requests.
 * Tracks responseTimeMs, keeps last known data on failure, and requires 2 consecutive
 * failures before showing "Connection lost" so single chaos-mode 500s don't flicker.
 */
export function useCityPolling(onCityData) {
  const [city, setCity] = useState(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isWakingUp, setIsWakingUp] = useState(false);
  const [isConnectionLost, setIsConnectionLost] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [responseTimeMs, setResponseTimeMs] = useState(null);

  const consecutiveFailuresRef = useRef(0);
  const hasLoadedOnceRef = useRef(false);
  const inFlightRef = useRef(false);
  const timerRef = useRef(null);
  const mountedRef = useRef(true);
  const abortRef = useRef(null);
  const runPollRef = useRef(null);
  const onCityDataRef = useRef(onCityData);

  useEffect(() => {
    onCityDataRef.current = onCityData;
  }, [onCityData]);

  const runPoll = useCallback(async () => {
    if (!mountedRef.current || inFlightRef.current) return;
    inFlightRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;
    const startMs = performance.now();

    try {
      const data = await fetchCity(controller.signal);
      if (!mountedRef.current) return;

      const elapsed = Math.max(1, Math.round(performance.now() - startMs));
      const next = evaluatePollingAttempt({
        prevFailures: consecutiveFailuresRef.current,
        hasLoadedOnce: true,
        succeeded: true,
      });
      consecutiveFailuresRef.current = next.consecutiveFailures;
      hasLoadedOnceRef.current = true;
      setCity(data);
      onCityDataRef.current?.(data);
      setResponseTimeMs(elapsed);
      setIsInitialLoading(false);
      setIsWakingUp(false);
      setIsConnectionLost(next.isConnectionLost);
      setLastUpdated(Date.now());
    } catch (err) {
      if (!mountedRef.current) return;
      if (err.name === "AbortError" && !err.isTimeout) return;
      const next = evaluatePollingAttempt({
        prevFailures: consecutiveFailuresRef.current,
        hasLoadedOnce: hasLoadedOnceRef.current,
        succeeded: false,
      });
      consecutiveFailuresRef.current = next.consecutiveFailures;
      if (next.isConnectionLost) {
        setIsConnectionLost(true);
      }
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => runPollRef.current?.(), POLL_INTERVAL_MS);
      }
    }
  }, []);

  useEffect(() => {
    runPollRef.current = runPoll;
  }, [runPoll]);

  useEffect(() => {
    mountedRef.current = true;

    const wakeTimer = setTimeout(() => {
      if (mountedRef.current && !hasLoadedOnceRef.current) {
        setIsWakingUp(true);
      }
    }, WAKEUP_DELAY_MS);

    const initTimer = setTimeout(() => runPollRef.current?.(), 0);

    return () => {
      mountedRef.current = false;
      clearTimeout(wakeTimer);
      clearTimeout(initTimer);
      clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [runPoll]);

  const refreshNow = useCallback(() => {
    if (!inFlightRef.current) {
      clearTimeout(timerRef.current);
      runPoll();
    }
  }, [runPoll]);

  return {
    city,
    isInitialLoading,
    isWakingUp,
    isConnectionLost,
    lastUpdated,
    responseTimeMs,
    refreshNow,
  };
}
