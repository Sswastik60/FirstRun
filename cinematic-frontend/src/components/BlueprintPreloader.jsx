import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

const TARGET_TEXT = 'Architect experiments that move metrics and prove truth.';
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-*';

export default function BlueprintPreloader({ onDone }) {
  const [text, setText] = useState('');
  const [exiting, setExiting] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    let step = 0;
    const total = 24;
    const interval = setInterval(() => {
      step += 1;
      const lockedCount = Math.floor((step / total) * TARGET_TEXT.length);
      let next = '';
      for (let i = 0; i < TARGET_TEXT.length; i++) {
        if (i < lockedCount || TARGET_TEXT[i] === ' ' || TARGET_TEXT[i] === '.') {
          next += TARGET_TEXT[i];
        } else {
          next += GLYPHS[(i + step * 3) % GLYPHS.length];
        }
      }
      setText(next);
      if (step >= total) clearInterval(interval);
    }, 38);

    const exitTimer = setTimeout(() => setExiting(true), 1250);
    const doneTimer = setTimeout(() => onDoneRef.current?.(), 1800);

    return () => {
      clearInterval(interval);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  return (
    <motion.div
      className="cad-preloader"
      style={{ pointerEvents: exiting ? 'none' : 'auto' }}
      initial={{ opacity: 1 }}
      animate={exiting ? { opacity: 0, scale: 1.06 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Loading FirstRun Studio"
    >
      <svg className="cad-svg" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {/* Horizontal & vertical drafting alignment guides */}
        {[240, 380, 520].map((y) => (
          <motion.line
            key={`h-${y}`}
            x1="0"
            y1={y}
            x2="1200"
            y2={y}
            className="cad-line"
            initial={{ pathLength: 0, opacity: 0.1 }}
            animate={{ pathLength: 1, opacity: 0.34 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
          />
        ))}
        {[340, 600, 860].map((x) => (
          <motion.line
            key={`v-${x}`}
            x1={x}
            y1="0"
            x2={x}
            y2="760"
            className="cad-line"
            initial={{ pathLength: 0, opacity: 0.08 }}
            animate={{ pathLength: 1, opacity: 0.24 }}
            transition={{ duration: 0.9, delay: 0.08, ease: 'easeOut' }}
          />
        ))}

        {/* Concentric dashed orbital compass */}
        <motion.circle
          cx="600"
          cy="380"
          r="210"
          className="cad-circle"
          initial={{ rotate: -45, opacity: 0 }}
          animate={{ rotate: 0, opacity: 0.55 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.circle
          cx="600"
          cy="380"
          r="128"
          className="cad-circle dashed"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.4 }}
          transition={{ duration: 1.0, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Intersecting triangular Delta construction lines forming the prism emblem */}
        <motion.path
          d="M 600 130 L 820 530 L 380 530 Z"
          className="cad-triangle"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.95, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d="M 600 245 L 718 455 L 482 455 Z"
          className="cad-triangle inner"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.85, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>

      <div className="cad-bottom">
        <span className="cad-scramble">{text}</span>
        <button type="button" className="cad-skip" onClick={onDone}>
          SKIP INTRO →
        </button>
      </div>
    </motion.div>
  );
}
