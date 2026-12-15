import { useEffect, RefObject } from 'react';
import { clamp } from '../lib/scrollMath';

/**
 * Single requestAnimationFrame scroll loop driving a pinned 400vh stage.
 * Pauses when off-screen, skips identical frames, and shows static final state
 * under prefers-reduced-motion or mobile (< 768px).
 */
export function useScrollStage(
  stageRef: RefObject<HTMLElement | null>,
  onProgress: (p: number) => void
) {
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof window === 'undefined') return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;
    if (reduced || isMobile) {
      onProgress(1);
      return;
    }

    let rafId = 0;
    let lastP = -1;
    let visible = true;

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '100px 0px' }
    );
    io.observe(el);

    const tick = () => {
      if (visible) {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        if (rect.bottom >= 0 && rect.top <= vh) {
          const p = clamp(-rect.top / Math.max(1, rect.height - vh));
          if (Math.abs(p - lastP) >= 0.0005) {
            lastP = p;
            onProgress(p);
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    onProgress(0);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, [stageRef, onProgress]);
}
