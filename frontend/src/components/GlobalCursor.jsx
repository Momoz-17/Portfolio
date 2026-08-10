import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';

export default function GlobalCursor() {
  const [isHovering, setIsHovering] = useState(false);
  const [cursorText, setCursorText] = useState('');
  
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  // Smooth spring physics for fluid movement
  const springConfig = { damping: 25, stiffness: 250 };
  const springX = useSpring(cursorX, springConfig);
  const springY = useSpring(cursorY, springConfig);

  useEffect(() => {
    const handleMouseMove = (e) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);

      // Detect if hovering over clickable/interactive elements anywhere on the page
      const target = e.target;
      const interactiveEl = target.closest('a, button, input, textarea, [role="button"], .cursor-hover');

      if (interactiveEl) {
        setIsHovering(true);
        // Custom text support via data-cursor attribute (e.g. data-cursor="View")
        const text = interactiveEl.getAttribute('data-cursor');
        setCursorText(text || '');
      } else {
        setIsHovering(false);
        setCursorText('');
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [cursorX, cursorY]);

  return (
    <motion.div
      style={{
        position: 'fixed',
        left: springX,
        top: springY,
        pointerEvents: 'none',
        zIndex: 9999,
        transform: 'translate(-50%, -50%)',
      }}
      className="hidden md:block" // Hidden on mobile/touch screens for best UX
    >
      <motion.div
        animate={{
          width: isHovering ? (cursorText ? 84 : 36) : 14,
          height: isHovering ? 36 : 14,
        }}
        transition={{ ease: 'easeInOut', duration: 0.18 }}
        className="flex items-center justify-center rounded-full bg-blue-500/40 backdrop-blur-md border border-blue-400/40 shadow-lg text-white dark:bg-white/40 dark:border-white/60 dark:text-black"
      >
        <AnimatePresence>
          {isHovering && (
            <motion.div
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              className="inline-flex items-center text-xs font-semibold px-2"
            >
              {cursorText ? (
                <span>{cursorText}</span>
              ) : (
                <ArrowUpRight className="h-4 w-4" />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}