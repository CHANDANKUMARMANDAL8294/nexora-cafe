import { useMemo } from 'react';
import { motion } from 'framer-motion';

const SEGMENT_THEMES = [
  { fill: '#3E271A', text: '#FAF5ED', sub: 'TRY AGAIN', accent: '#C68B59' }, // 0%
  { fill: '#FAF5ED', text: '#2D1D14', sub: 'DISCOUNT', accent: '#A96E3E' },  // 2%
  { fill: '#8E5A31', text: '#FFFDF9', sub: 'DISCOUNT', accent: '#F2E5B7' },  // 3%
  { fill: '#EFE2CD', text: '#1E130D', sub: 'DISCOUNT', accent: '#8E5A31' },  // 5%
  { fill: '#2D1D14', text: '#F2E5B7', sub: 'LUCKY WIN', accent: '#D9B94E' }, // 7%
  { fill: '#C9A227', text: '#1E130D', sub: 'JACKPOT!', accent: '#FFFDF9' },  // 10%
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return ['M', cx, cy, 'L', start.x, start.y, 'A', r, r, 0, largeArc, 0, end.x, end.y, 'Z'].join(' ');
}

export function SpinWheel({ segments, rotation, isSpinning, onSpinComplete, size = 340 }) {
  const count = segments.length || 6;
  const sliceAngle = 360 / count;
  const cx = 200;
  const cy = 200;
  const radius = 172;

  const pins = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count * 2; i += 1) {
      const p = polarToCartesian(cx, cy, 186, i * (360 / (count * 2)));
      arr.push(p);
    }
    return arr;
  }, [count]);

  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: '100%', maxWidth: size }}>
      {/* Ambient golden glow */}
      <div
        className={`absolute inset-4 rounded-full blur-2xl transition-opacity duration-700 pointer-events-none ${
          isSpinning ? 'opacity-70 bg-gold-400/35' : 'opacity-40 bg-caramel-400/30'
        }`}
      />

      {/* Top Pointer */}
      <motion.div
        className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_6px_12px_rgba(20,12,8,0.55)]"
        animate={isSpinning ? { rotate: [0, -10, 0, -8, 0] } : { rotate: 0 }}
        transition={
          isSpinning
            ? { repeat: Infinity, duration: 0.24, ease: 'easeInOut' }
            : { type: 'spring', stiffness: 400, damping: 18 }
        }
        style={{ transformOrigin: '50% 10%' }}
      >
        <svg width="42" height="52" viewBox="0 0 42 52" fill="none">
          <path
            d="M21 50L5 14C3.5 9.5 6.8 4 11.8 4H30.2C35.2 4 38.5 9.5 37 14L21 50Z"
            fill="url(#pointerGold)"
            stroke="#1E130D"
            strokeWidth="2.5"
          />
          <circle cx="21" cy="14" r="5" fill="#1E130D" stroke="#F2E5B7" strokeWidth="1.5" />
          <defs>
            <linearGradient id="pointerGold" x1="21" y1="4" x2="21" y2="50" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F2E5B7" />
              <stop offset="0.55" stopColor="#C9A227" />
              <stop offset="1" stopColor="#8E5A31" />
            </linearGradient>
          </defs>
        </svg>
      </motion.div>

      {/* Wheel SVG */}
      <svg viewBox="0 0 400 400" className="w-full h-auto drop-shadow-[0_22px_38px_rgba(20,12,8,0.4)]">
        <defs>
          <radialGradient id="rimGrad" cx="50%" cy="50%" r="50%">
            <stop offset="86%" stopColor="#3E271A" />
            <stop offset="93%" stopColor="#C9A227" />
            <stop offset="100%" stopColor="#1E130D" />
          </radialGradient>
          <radialGradient id="hubGrad" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#F2E5B7" />
            <stop offset="50%" stopColor="#C9A227" />
            <stop offset="100%" stopColor="#7A5216" />
          </radialGradient>
        </defs>

        {/* Outer fixed rim */}
        <circle cx={cx} cy={cy} r="196" fill="url(#rimGrad)" stroke="#140C08" strokeWidth="2" />
        <circle cx={cx} cy={cy} r="176" fill="none" stroke="rgba(242,229,183,0.45)" strokeWidth="1.5" />

        {/* Rotating wheel disc */}
        <motion.g
          animate={{ rotate: rotation }}
          transition={
            isSpinning
              ? { duration: 5.2, ease: [0.15, 0.9, 0.22, 1] }
              : { duration: 0.2 }
          }
          onAnimationComplete={() => {
            if (isSpinning && onSpinComplete) {
              onSpinComplete();
            }
          }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        >
          {segments.map((seg, i) => {
            const start = i * sliceAngle;
            const end = (i + 1) * sliceAngle;
            const mid = start + sliceAngle / 2;
            const theme = SEGMENT_THEMES[i % SEGMENT_THEMES.length];
            const labelPos = polarToCartesian(cx, cy, 114, mid);

            return (
              <g key={seg.discount}>
                <path
                  d={describeSlice(cx, cy, radius, start, end)}
                  fill={theme.fill}
                  stroke="#C9A227"
                  strokeWidth="1.6"
                />
                <g transform={`translate(${labelPos.x}, ${labelPos.y}) rotate(${mid})`}>
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={theme.text}
                    fontFamily="'Playfair Display', Georgia, serif"
                    fontWeight="700"
                    fontSize={seg.discount === 10 ? '26' : '25'}
                  >
                    {seg.discount}%
                  </text>
                  <text
                    y="19"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={theme.accent}
                    fontFamily="'Plus Jakarta Sans', sans-serif"
                    fontWeight="700"
                    fontSize="8.5"
                    letterSpacing="1.6"
                  >
                    {seg.discount === 0 ? 'NO LUCK' : 'OFF'}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Inner subtle decorative ring */}
          <circle cx={cx} cy={cy} r="44" fill="none" stroke="rgba(242,229,183,0.4)" strokeWidth="1" />
        </motion.g>

        {/* Brass rim studs */}
        {pins.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r="4.2"
            fill={idx % 2 === 0 ? '#F2E5B7' : '#C9A227'}
            stroke="#1E130D"
            strokeWidth="1"
          />
        ))}

        {/* Fixed center hub */}
        <circle cx={cx} cy={cy} r="36" fill="#1E130D" stroke="#D9B94E" strokeWidth="3" />
        <circle cx={cx} cy={cy} r="28" fill="url(#hubGrad)" />
        <text
          x={cx}
          y={cy - 3}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#1E130D"
          fontFamily="'Playfair Display', Georgia, serif"
          fontWeight="700"
          fontSize="10"
          letterSpacing="1.4"
        >
          NEXORA
        </text>
        <text
          x={cx}
          y={cy + 9}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#2D1D14"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="700"
          fontSize="6.5"
          letterSpacing="2"
        >
          CAFE
        </text>
      </svg>
    </div>
  );
}
