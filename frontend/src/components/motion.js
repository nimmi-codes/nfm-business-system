import { useReducedMotion } from 'framer-motion';

// Page changes take about 300ms: a short fade out, then a fade and slide in.
// With "reduce motion" switched on, everything is instant.
export function usePageMotion() {
  const reduced = useReducedMotion();
  return {
    initial: reduced ? false : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.2, ease: 'easeOut' } },
    exit: { opacity: reduced ? 1 : 0, y: reduced ? 0 : -8, transition: { duration: reduced ? 0 : 0.1 } },
  };
}

export const scrollTop = () => window.scrollTo(0, 0);
