import { useEffect, type RefObject } from 'react';

export function useOnClickOutside(ref: RefObject<HTMLElement | null>, handler: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const listener = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) handler();
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && handler();
    document.addEventListener('pointerdown', listener);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', listener);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, handler, enabled]);
}
