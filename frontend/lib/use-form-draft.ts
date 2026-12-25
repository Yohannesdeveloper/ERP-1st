'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const DRAFT_PREFIX = 'erp:draft:';

/**
 * Persists form draft state in localStorage across page refreshes when enabled.
 */
export function useFormDraft<T extends Record<string, unknown>>(
  key: string,
  initialValue: T,
  enabled = true
) {
  const storageKey = `${DRAFT_PREFIX}${key}`;
  const initialRef = useRef(initialValue);

  const readDraft = useCallback((): T | null => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...initialRef.current, ...parsed };
      }
    } catch {
      // Ignore malformed draft JSON
    }
    return null;
  }, [storageKey]);

  const [state, setState] = useState<T>(() => {
    if (!enabled || typeof window === 'undefined') return initialValue;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return initialValue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...initialValue, ...parsed };
      }
    } catch {
      // Ignore malformed draft JSON
    }
    return initialValue;
  });

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [enabled, state, storageKey]);

  const clearDraft = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
    }
    setState(initialRef.current);
  }, [storageKey]);

  const restoreDraft = useCallback(() => {
    setState(readDraft() ?? initialRef.current);
  }, [readDraft]);

  return [state, setState, clearDraft, restoreDraft] as const;
}
