import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Heart {
  id: number;
  x: number;
  size: number;
  delay: number;
  duration: number;
  opacity: number;
  color: string;
  rot: number;
}

const HEART_COLORS = [
  '#ff2d8e',
  '#e879f9',
  '#f9a8d4',
  '#c026d3',
  '#fb7185',
  '#a78bfa',
];

function HeartSVG({ color, size }: { color: string; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}>
      <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z" />
    </svg>
  );
}

export function FloatingHearts() {
  const [hearts, setHearts] = useState<Heart[]>([]);

  useEffect(() => {
    let id = 0;

    const spawn = () => {
      const heart: Heart = {
        id: id++,
        x: Math.random() * 100,
        size: 8 + Math.random() * 18,
        delay: 0,
        duration: 8 + Math.random() * 10,
        opacity: 0.2 + Math.random() * 0.5,
        color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
        rot: Math.random() * 30 - 15,
      };
      setHearts(prev => [...prev.slice(-18), heart]);
    };

    spawn();
    const interval = setInterval(spawn, 1200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden>
      <AnimatePresence>
        {hearts.map(h => (
          <motion.div
            key={h.id}
            initial={{ opacity: 0, y: '100vh', scale: 0.5, rotate: h.rot }}
            animate={{ opacity: [0, h.opacity, h.opacity * 0.7, 0], y: '-20vh', scale: [0.5, 1, 1.1, 0.9], rotate: h.rot + 20 }}
            transition={{ duration: h.duration, ease: 'easeOut' }}
            exit={{ opacity: 0 }}
            style={{ position: 'absolute', left: `${h.x}%`, bottom: 0 }}
          >
            <HeartSVG color={h.color} size={h.size} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function SparkleParticle({ x, y }: { x: number; y: number }) {
  return (
    <motion.div
      initial={{ opacity: 1, scale: 0, rotate: 0 }}
      animate={{ opacity: 0, scale: 1.5, rotate: 180 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="fixed pointer-events-none z-50"
      style={{ left: x - 8, top: y - 8 }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="#ff2d8e">
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
      </svg>
    </motion.div>
  );
}
