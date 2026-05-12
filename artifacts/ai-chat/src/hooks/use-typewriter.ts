import { useState, useEffect, useRef } from 'react';

/**
 * Animates text character-by-character for historical AI messages.
 * Only runs on first mount — once done, stays at full text.
 */
export function useTypewriter(text: string, speed = 18, enabled = true) {
  const [displayed, setDisplayed] = useState(enabled ? '' : text);
  const [done, setDone] = useState(!enabled);
  const indexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!enabled) {
      setDisplayed(text);
      setDone(true);
      return;
    }

    indexRef.current = 0;
    setDisplayed('');
    setDone(false);

    timerRef.current = setInterval(() => {
      indexRef.current++;
      setDisplayed(text.slice(0, indexRef.current));
      if (indexRef.current >= text.length) {
        clearInterval(timerRef.current!);
        setDone(true);
      }
    }, speed);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
    // Only run once on mount — intentionally omitting 'text' from deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { displayed, done };
}
