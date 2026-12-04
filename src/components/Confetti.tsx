import { motion } from "framer-motion";
import { useMemo } from "react";

const COLORS = ["#22c55e", "#4ade80", "#a78bfa", "#f472b6", "#facc15", "#38bdf8", "#fb923c"];

/** Ekranın ortasından patlayan konfeti (yalnızca CSS dönüşümleri, düşük cihazda da akıcı) */
export function Confetti({ count = 46, emoji }: { count?: number; emoji?: string[] }) {
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => {
    const ang = Math.random() * Math.PI * 2;
    const dist = 140 + Math.random() * 260;
    return {
      i, x: Math.cos(ang) * dist, y: Math.sin(ang) * dist - 120, r: Math.random() * 720 - 360,
      c: COLORS[i % COLORS.length], d: Math.random() * 0.15, w: 6 + Math.random() * 8,
      e: emoji && i % 3 === 0 ? emoji[i % emoji.length] : null,
    };
  }), [count, emoji]);
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b) => (
        <motion.span key={b.i} className="confetti-bit"
          style={b.e ? { fontSize: 26 } : { width: b.w, height: b.w * 1.6, background: b.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 420], opacity: [1, 1, 0], rotate: b.r, scale: 1 }}
          transition={{ duration: 1.9, delay: b.d, ease: [0.16, 1, 0.3, 1], times: [0, 0.45, 1] }}>
          {b.e}
        </motion.span>
      ))}
    </div>
  );
}
