import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { FormationName } from '../content/profile';
import type { PetalField } from './PetalField';

/**
 * Runs the petal canvas. While `stage` is set (the chat is open) petals gather
 * there. Otherwise they gather at whichever [data-formation] is nearest the
 * middle of the window.
 */
export function usePetals(canvas: RefObject<HTMLCanvasElement | null>, stage: { el: Element; name: FormationName } | null) {
  const field = useRef<PetalField | null>(null);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  const update = useCallback(() => {
    if (stageRef.current) {
      field.current?.show(stageRef.current.name, stageRef.current.el);
      return;
    }
    let best: HTMLElement | null = null;
    let distance = Infinity;
    for (const el of document.querySelectorAll<HTMLElement>('[data-formation]')) {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - innerHeight / 2);
      if (d < distance) [best, distance] = [el, d];
    }
    if (!best) return;
    document.getElementById('ground')!.style.backgroundColor = best.dataset.ground ?? '';
    field.current?.show(best.dataset.formation as FormationName, best);
  }, []);

  useEffect(() => {
    let gone = false;
    import('./PetalField')
      .then(({ PetalField }) => PetalField.create(canvas.current!))
      .then((f) => {
        if (gone) return f.dispose();
        field.current = f;
        if (import.meta.env.DEV) Object.assign(window, { petals: f });
        document.documentElement.dataset.petals = 'on';
        update();
      })
      .catch((err) => {
        // No WebGL: the page shows plain text versions of the pictures instead.
        console.warn('Petals are off.', err);
        if (!gone) document.documentElement.dataset.petals = 'off';
      });
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => {
      gone = true;
      field.current?.dispose();
      field.current = null;
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
    };
  }, [canvas, update]);

  useEffect(update, [stage, update]);
}
