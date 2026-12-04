export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="bm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#22c55e" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill="#07070f" stroke="url(#bm)" strokeWidth="2" />
      <circle cx="20" cy="20" r="13" fill="none" stroke="rgba(255,255,255,.18)" />
      <circle cx="20" cy="20" r="9" fill="none" stroke="rgba(255,255,255,.12)" />
      <path d="M8 20h4l2-5 3 10 3-14 3 12 2-6 2 3h5" fill="none" stroke="url(#bm)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ size = 34 }: { size?: number }) {
  return (
    <div className="brand">
      <BrandMark size={size} />
      <div className="brand-name" style={{ fontSize: size * 0.72 }}>
        Frekans<span>.</span>
      </div>
    </div>
  );
}
