import { useCallback, useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Observes a single section or slide row once and marks it revealed.
 * Falls back immediately to visible under reduced motion or missing IntersectionObserver.
 */
export function useReveal(options = {}) {
  const { threshold = 0.14, rootMargin = '0px 0px -6% 0px' } = options;
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (revealed) return undefined;
    const node = ref.current;
    if (!node || typeof IntersectionObserver !== 'function') {
      setRevealed(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [revealed, threshold, rootMargin]);

  return [ref, revealed];
}

/**
 * Provides restrained magnetic cursor offset CSS custom properties on fine desktop pointers.
 */
export function useMagneticButton(maxOffset = 4.5) {
  const onPointerMove = useCallback(
    (e) => {
      if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty('--mag-x', `${(relX * maxOffset * 2).toFixed(2)}px`);
      el.style.setProperty('--mag-y', `${(relY * maxOffset * 2).toFixed(2)}px`);
    },
    [maxOffset],
  );

  const onPointerLeave = useCallback((e) => {
    const el = e.currentTarget;
    el.style.setProperty('--mag-x', '0px');
    el.style.setProperty('--mag-y', '0px');
  }, []);

  return { onPointerMove, onPointerLeave };
}

/**
 * Tracks active chapter section ID for the subtle vertical slide rail on wide viewports.
 */
export function useActiveSection(sectionIds) {
  const [activeId, setActiveId] = useState(sectionIds[0] || 'top');

  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return undefined;
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (elements.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        let best = null;
        for (const entry of entries) {
          if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) {
            best = entry;
          }
        }
        if (best?.target?.id) {
          setActiveId(best.target.id);
        }
      },
      { threshold: [0.2, 0.45, 0.7], rootMargin: '-12% 0px -25% 0px' },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sectionIds]);

  return activeId;
}
