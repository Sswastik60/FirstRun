const ANON_ID_STORAGE_KEY = 'firstrun_anon_id';
const CONVERSION_PREFIX = 'firstrun_converted_';

function createUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateAnonId() {
  try {
    const existing = window.localStorage.getItem(ANON_ID_STORAGE_KEY);
    if (existing) {
      return existing;
    }
    const fresh = `anon_${createUuid()}`;
    window.localStorage.setItem(ANON_ID_STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return `anon_${createUuid()}`;
  }
}

export function rotateAnonId() {
  const fresh = `anon_${createUuid()}`;
  try {
    window.localStorage.setItem(ANON_ID_STORAGE_KEY, fresh);
  } catch {
    // Ignore storage failures in restricted contexts.
  }
  return fresh;
}

export function hasRecordedConversion(anonId) {
  if (!anonId) return false;
  try {
    return window.localStorage.getItem(`${CONVERSION_PREFIX}${anonId}`) === '1';
  } catch {
    return false;
  }
}

export function markConversionRecorded(anonId) {
  if (!anonId) return;
  try {
    window.localStorage.setItem(`${CONVERSION_PREFIX}${anonId}`, '1');
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

export function shortId(anonId) {
  if (!anonId) return 'unknown';
  return anonId.length > 14 ? `${anonId.slice(0, 14)}…` : anonId;
}
