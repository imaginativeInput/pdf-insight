import { useEffect, useRef } from 'react';

/**
 * Moves keyboard and screen reader focus to an element when it appears,
 * and again whenever it starts to describe something new.
 */
export function useFocusOn<T extends HTMLElement>(subject: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => ref.current?.focus(), [subject]);
  return ref;
}
