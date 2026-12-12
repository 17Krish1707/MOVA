import React from 'react';

interface MovaLogoProps {
  variant?: 'horizontal' | 'icon';
  theme?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'w-8 h-8', svg: 'w-5 h-5', title: 'text-base', sub: 'text-[11px]' },
  md: { box: 'w-9 h-9', svg: 'w-5 h-5', title: 'text-lg', sub: 'text-xs' },
  lg: { box: 'w-11 h-11', svg: 'w-6 h-6', title: 'text-xl', sub: 'text-xs' },
};

export const MovaMark: React.FC<{
  className?: string;
  theme?: 'dark' | 'light';
}> = ({ className = 'w-6 h-6', theme = 'dark' }) => {
  const primaryStroke = theme === 'dark' ? '#F1F5F9' : '#0F172A';
  const accentFill = '#0EA5E9';
  const accentHighlight = '#38BDF8';

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left origin pillar & center valley of the M-route */}
      <path
        d="M6.5 23.5V9.5C6.5 8.1 8.2 7.4 9.2 8.4L16 15.2L21.2 10"
        stroke={primaryStroke}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right destination leg of the M */}
      <path
        d="M25.5 14.5V24.5"
        stroke={primaryStroke}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Negative-space directional route node at top-right */}
      <circle cx="25.5" cy="8.5" r="3.2" fill={accentFill} />
      <circle cx="25.5" cy="8.5" r="1.3" fill={accentHighlight} />
      {/* Origin waypoint anchor at bottom-left */}
      <circle cx="6.5" cy="24.5" r="2.2" fill={accentFill} />
    </svg>
  );
};

export const MovaLogo: React.FC<MovaLogoProps> = ({
  variant = 'horizontal',
  theme = 'dark',
  size = 'sm',
  subtitle,
  className = '',
}) => {
  const dims = SIZE_MAP[size];
  const containerClasses =
    theme === 'dark'
      ? 'bg-slate-950 border-slate-800'
      : 'bg-white border-slate-200';
  const titleClasses = theme === 'dark' ? 'text-slate-100' : 'text-slate-900';
  const subClasses = theme === 'dark' ? 'text-slate-400' : 'text-slate-500';

  if (variant === 'icon') {
    return (
      <div
        className={`${dims.box} rounded-lg border ${containerClasses} flex items-center justify-center shrink-0 ${className}`}
      >
        <MovaMark className={dims.svg} theme={theme} />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div
        className={`${dims.box} rounded-lg border ${containerClasses} flex items-center justify-center shrink-0`}
      >
        <MovaMark className={dims.svg} theme={theme} />
      </div>
      <div className="min-w-0">
        <span
          className={`font-bold ${dims.title} tracking-[0.08em] ${titleClasses} block leading-none`}
        >
          MOVA
        </span>
        {subtitle && (
          <span
            className={`${dims.sub} font-medium ${subClasses} block mt-1 leading-none truncate`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};
