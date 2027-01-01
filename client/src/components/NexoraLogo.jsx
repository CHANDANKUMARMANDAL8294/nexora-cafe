export function NexoraLogo({ variant = 'dark', size = 'md', showSubtitle = false }) {
  const isLight = variant === 'light';
  const sizes = {
    sm: { icon: 28, text: 'text-lg', sub: 'text-[9px]' },
    md: { icon: 34, text: 'text-xl', sub: 'text-[10px]' },
    lg: { icon: 44, text: 'text-3xl', sub: 'text-xs' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <circle
          cx="24"
          cy="24"
          r="22"
          stroke={isLight ? '#D9B94E' : '#C68B59'}
          strokeWidth="1.5"
          fill={isLight ? 'rgba(201,162,39,0.08)' : 'rgba(45,29,20,0.06)'}
        />
        <path
          d="M19 16C19 13 21.5 12 21.5 9.5M24 15C24 12 26.5 11 26.5 8.5M29 16C29 13.5 31 12.5 31 10"
          stroke={isLight ? '#E8D284' : '#A96E3E'}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M14 20H32V28C32 33 28 36 23 36C18 36 14 33 14 28V20Z"
          fill={isLight ? '#FAF5ED' : '#2D1D14'}
        />
        <path
          d="M32 22.5H34.5C36.7 22.5 38 24 38 26C38 28 36.7 29.5 34.5 29.5H32"
          stroke={isLight ? '#D9B94E' : '#C68B59'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M11 38.5H35"
          stroke={isLight ? '#D9B94E' : '#C68B59'}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif font-semibold tracking-[0.2em] ${s.text} ${
            isLight ? 'text-cream-50' : 'text-espresso-900'
          }`}
        >
          NEXORA
        </span>
        {showSubtitle && (
          <span
            className={`font-sans tracking-[0.32em] uppercase mt-1 ${s.sub} ${
              isLight ? 'text-gold-300' : 'text-caramel-700'
            }`}
          >
            Specialty Cafe
          </span>
        )}
      </span>
    </span>
  );
}
