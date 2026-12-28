import { useCallback, useState } from "react";

const STORAGE_KEY = "citypulse_prefs_v1";

const DEFAULT_PREFS = {
  filter: "all",
  sortBy: "default",
  viewMode: "model",
  spacing: "comfortable",
  isEvening: false,
  soundEnabled: false,
  detailMode: "auto",
  hasSeenGuide: false,
  logCollapsed: false,
  rightPanelWidth: "normal", // "normal" | "wide" | "collapsed"
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function useLocalPrefs() {
  const [prefs, setPrefs] = useState(loadPrefs);

  const updatePref = useCallback((key, value) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const resetLayout = useCallback(() => {
    setPrefs((prev) => {
      const next = {
        ...prev,
        spacing: "comfortable",
        logCollapsed: false,
        rightPanelWidth: "normal",
        viewMode: "model",
        isEvening: false,
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  return { prefs, updatePref, resetLayout };
}
