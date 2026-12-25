import { useEffect, useRef, useState } from 'react';

const GROWS = 'a, button, .card, [role="button"], summary';
// The normal cursor stays on form inputs and tables.
const NORMAL = 'input, select, textarea, label, table';

export default function Cursor() {
  const dot = useRef(null);
  const ring = useRef(null);
  // Only for a mouse. Touch screens keep things as they are.
  const [enabled] = useState(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  useEffect(() => {
    if (!enabled) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const html = document.documentElement;
    let target = { x: -100, y: -100 };
    let trail = null;
    let frame = 0;

    const place = (el, { x, y }) => {
      if (el) el.style.translate = `${x}px ${y}px`;
    };
    const follow = () => {
      trail = { x: trail.x + (target.x - trail.x) * 0.18, y: trail.y + (target.y - trail.y) * 0.18 };
      place(ring.current, trail);
      const far = Math.abs(target.x - trail.x) + Math.abs(target.y - trail.y) > 0.4;
      frame = far ? requestAnimationFrame(follow) : 0;
    };

    const move = (event) => {
      if (event.pointerType === 'touch') return;
      target = { x: event.clientX, y: event.clientY };
      trail ??= target;
      const el = event.target instanceof Element ? event.target : null;
      const normal = Boolean(el?.closest(NORMAL));
      html.classList.add('has-cursor');
      html.classList.toggle('cursor-normal', normal);
      html.classList.toggle('cursor-grow', !normal && Boolean(el?.closest(GROWS)));
      place(dot.current, target);
      if (!reduced && !frame) frame = requestAnimationFrame(follow);
    };
    const leave = () => html.classList.remove('has-cursor');

    window.addEventListener('pointermove', move);
    html.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      html.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(frame);
      html.classList.remove('has-cursor', 'cursor-normal', 'cursor-grow');
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div aria-hidden="true">
      <div className="cursor cursor-ring" ref={ring} />
      <div className="cursor cursor-dot" ref={dot} />
    </div>
  );
}
