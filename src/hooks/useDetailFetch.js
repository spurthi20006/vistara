import { useState, useEffect, useCallback } from 'react';

export function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function hasItems(value) {
  return Array.isArray(value) && value.length > 0;
}

export function useDetailFetch(id, fetchById) {
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setErrorMessage('');

    Promise.resolve()
      .then(() => fetchById(id))
      .then((item) => {
        if (cancelled) return;
        if (!item) {
          setStatus('not-found');
        } else {
          setStatus('ready');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(err?.message || 'Unable to load details right now.');
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [id, fetchById, attempt]);

  return { status, errorMessage, retry };
}
