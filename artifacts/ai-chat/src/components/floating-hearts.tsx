import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Heart {
  id: number;
  x: number;
  size: number;
  duration: number;
  opacity: number;
  color: string;
  rot: number;
  shape: 'heart' | 'bubble' | 'star' | 'ring';
}

const HEART_COLORS = [
  '#ff2d8e', '#e879f9', '#f9a8d4',
  '#c026d3', '#fb7185', '#a78bfa',
  '#f472b6', '#e11d74',
];

function HeartShape({ color, size, shape }: { color: string; size: number; shape: Heart['shape'] }) {
  const glow = `drop-shadow(0 0 ${size * 0.4}px ${color}99)`;
  if (shape === 'heart') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color} style={{ filter: glow }}>
        <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z" />
      </svg>
    );
  }
  if (shape === 'ring') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" style={{ filter: glow }}>
        <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z" />
      </svg>
    );
  }
  if (shape === 'star') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color} style={{ filter: glow }}>
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
      </svg>
    );
  }
  // bubble
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ filter: glow }}>
      <circle cx="12" cy="12" r="10" fill={color} opacity="0.5" />
      <circle cx="9" cy="8" r="2.5" fill="white" opacity="0.35" />
    </svg>
  );
}

export function FloatingHearts() {
  const [hearts, setHearts] = useState<Heart[]>([]);

  useEffect(() => {
    let id = 0;
    const shapes: Heart['shape'][] = ['heart', 'heart', 'heart', 'ring', 'star', 'bubble'];

    const spawn = () => {
      const heart: Heart = {
        id: id++,
        x: Math.random() * 95,
        size: 8 + Math.random() * 22,
        duration: 9 + Math.random() * 9,
        opacity: 0.15 + Math.random() * 0.55,
        color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
        rot: Math.random() * 40 - 20,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
      };
      setHearts(prev => [...prev.slice(-22), heart]);
    };

    spawn();
    const interval = setInterval(spawn, 900);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden>
      {/* Romantic ambient glow orbs */}
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255,45,142,0.12) 0%, transparent 70%)',
          top: '10%', left: '-10%',
        }}
        animate={{ x: [0, 30, 0], y: [0, 20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute w-[400px] h-[400px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(192,38,211,0.1) 0%, transparent 70%)',
          bottom: '5%', right: '-5%',
        }}
        animate={{ x: [0, -25, 0], y: [0, -15, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
      />
      <motion.div
        className="absolute w-[300px] h-[300px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(124,58,237,0.08) 0%, transparent 70%)',
          top: '40%', right: '20%',
        }}
        animate={{ x: [0, 20, -10, 0], y: [0, -20, 10, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut', delay: 6 }}
      />

      <AnimatePresence>
        {hearts.map(h => (
          <motion.div
            key={h.id}
            initial={{ opacity: 0, y: '102vh', scale: 0.4, rotate: h.rot }}
            animate={{
              opacity: [0, h.opacity, h.opacity * 0.85, h.opacity * 0.4, 0],
              y: ['-5vh', '-30vh', '-60vh', '-85vh', '-110vh'],
              scale: [0.4, 1, 1.1, 0.95, 0.7],
              rotate: [h.rot, h.rot + 10, h.rot - 5, h.rot + 15, h.rot + 20],
            }}
            transition={{ duration: h.duration, ease: 'easeOut', times: [0, 0.15, 0.5, 0.8, 1] }}
            exit={{ opacity: 0 }}
            style={{ position: 'absolute', left: `${h.x}%`, bottom: 0 }}
          >
            <HeartShape color={h.color} size={h.size} shape={h.shape} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function SparkleParticle({ x, y }: { x: number; y: number }) {
  return (
    <>
      {[0, 60, 120, 180, 240, 300].map((angle, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0 }}
          animate={{
            opacity: 0,
            x: Math.cos((angle * Math.PI) / 180) * (20 + Math.random() * 15),
            y: Math.sin((angle * Math.PI) / 180) * (20 + Math.random() * 15),
            scale: 1,
          }}
          transition={{ duration: 0.55, ease: 'easeOut', delay: i * 0.02 }}
          className="fixed pointer-events-none z-50"
          style={{ left: x - 4, top: y - 4 }}
        >
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: HEART_COLORS[i % HEART_COLORS.length] }}
          />
        </motion.div>
      ))}
    </>
  );
}

export function UserAvatar({ name = 'You' }: { name?: string }) {
  return (
    <div
      className="h-7 w-7 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0 select-none"
      style={{
        background: 'linear-gradient(135deg, #7c3aed, #c026d3)',
        boxShadow: '0 0 10px rgba(124,58,237,0.5)',
      }}
    >
      {name[0].toUpperCase()}
    </div>
  );
}

export function GirlfriendAvatar({ pulse = false }: { pulse?: boolean }) {
  return (
    <motion.div
      animate={pulse ? {
        boxShadow: [
          '0 0 8px rgba(255,45,142,0.4)',
          '0 0 20px rgba(255,45,142,0.7)',
          '0 0 8px rgba(255,45,142,0.4)',
        ],
      } : {}}
      transition={{ duration: 1.4, repeat: Infinity }}
      className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 select-none overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #ff2d8e, #c026d3)',
        border: '1.5px solid rgba(255,100,200,0.4)',
      }}
    >
      {/* Cute girlfriend face SVG */}
      <svg viewBox="0 0 32 32" width="32" height="32" fill="none">
        {/* Face */}
        <circle cx="16" cy="16" r="14" fill="url(#gf-face)" />
        {/* Blush */}
        <ellipse cx="10" cy="19" rx="3.5" ry="2" fill="#ff6eb4" opacity="0.45" />
        <ellipse cx="22" cy="19" rx="3.5" ry="2" fill="#ff6eb4" opacity="0.45" />
        {/* Eyes */}
        <ellipse cx="12" cy="14" rx="2" ry="2.3" fill="#3d1a4a" />
        <ellipse cx="20" cy="14" rx="2" ry="2.3" fill="#3d1a4a" />
        <circle cx="12.7" cy="13.2" r="0.7" fill="white" />
        <circle cx="20.7" cy="13.2" r="0.7" fill="white" />
        {/* Eyelashes */}
        <line x1="11" y1="11.5" x2="10.2" y2="10.5" stroke="#3d1a4a" strokeWidth="0.8" strokeLinecap="round" />
        <line x1="12" y1="11" x2="12" y2="9.8" stroke="#3d1a4a" strokeWidth="0.8" strokeLinecap="round" />
        <line x1="13" y1="11.5" x2="13.8" y2="10.5" stroke="#3d1a4a" strokeWidth="0.8" strokeLinecap="round" />
        <line x1="19" y1="11.5" x2="18.2" y2="10.5" stroke="#3d1a4a" strokeWidth="0.8" strokeLinecap="round" />
        <line x1="20" y1="11" x2="20" y2="9.8" stroke="#3d1a4a" strokeWidth="0.8" strokeLinecap="round" />
        <line x1="21" y1="11.5" x2="21.8" y2="10.5" stroke="#3d1a4a" strokeWidth="0.8" strokeLinecap="round" />
        {/* Smile */}
        <path d="M12.5 20.5 Q16 23.5 19.5 20.5" stroke="#c026d3" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        {/* Hair */}
        <path d="M4 16 Q3 6 16 3 Q29 6 28 16 Q27 8 16 7 Q5 8 4 16Z" fill="#4a1a2e" />
        {/* Hair highlight */}
        <path d="M8 8 Q12 5 18 6" stroke="#7d3050" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" />
        <defs>
          <radialGradient id="gf-face" cx="40%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#ffcce0" />
            <stop offset="100%" stopColor="#f4a0c0" />
          </radialGradient>
        </defs>
      </svg>
    </motion.div>
  );
}
