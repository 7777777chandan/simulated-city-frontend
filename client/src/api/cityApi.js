const rawBaseUrl =
  (typeof import.meta.env !== "undefined" ? import.meta.env.VITE_API_URL : "") ||
  "http://localhost:4000";
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

/**
 * Fetch JSON with an AbortController timeout so requests never hang indefinitely.
 */
async function requestJson(path, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const externalSignal = options.signal;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Server error (${res.status})`);
      err.status = res.status;
      err.isServerError = res.status >= 500;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      const timeoutErr = new Error("Request timed out");
      timeoutErr.isTimeout = true;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export function fetchCity(signal) {
  return requestJson("/api/city", { signal }, 4500);
}

export function fetchHistory(limit = 100, signal) {
  return requestJson(`/api/city/history?limit=${limit}`, { signal }, 5000);
}

export function fetchEvents(since, signal) {
  const query = since !== null && since !== undefined ? `?since=${encodeURIComponent(since)}` : "";
  return requestJson(`/api/events${query}`, { signal }, 4500);
}

export function postDistrictAction(districtId, action) {
  return requestJson(
    `/api/districts/${encodeURIComponent(districtId)}/action`,
    {
      method: "POST",
      body: JSON.stringify({ action }),
    },
    8000
  );
}
