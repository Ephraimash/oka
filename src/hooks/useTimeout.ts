import { useCallback, useEffect, useRef } from "react";

export function useTimeout() {
  const timeoutRef = useRef<number | null>(null);

  const clearTimeout = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const scheduleTimeout = useCallback(
    (callback: () => void, delay: number) => {
      clearTimeout();
      timeoutRef.current = window.setTimeout(() => {
        timeoutRef.current = null;
        callback();
      }, delay);
    },
    [clearTimeout],
  );

  useEffect(() => clearTimeout, [clearTimeout]);

  return { scheduleTimeout, clearTimeout };
}
