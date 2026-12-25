import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useOutlet } from 'react-router-dom';
import { scrollTop, usePageMotion } from './motion.js';

// Holds on to the page it started with, so the old page can fade out.
function FrozenPage() {
  const outlet = useOutlet();
  const [page] = useState(outlet);
  return page;
}

// Animates only the page content. The nav, sidebar and background stay where they are.
export default function PageTransition() {
  const { pathname } = useLocation();
  const motionProps = usePageMotion();
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={scrollTop}>
      <motion.div key={pathname} {...motionProps}>
        <FrozenPage />
      </motion.div>
    </AnimatePresence>
  );
}
