import React from 'react';
import { useI18n } from '../lib/i18n';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 'md',
  showText = true,
  subtitle,
}) => {
  const { t, lang } = useI18n();
  const iconCls =
    size === 'lg' ? 'w-14 h-10' : size === 'sm' ? 'w-9 h-[26px]' : 'w-11 h-[31px]';
  const textCls =
    size === 'lg'
      ? 'text-3xl font-bold'
      : size === 'sm'
      ? 'text-base font-bold'
      : 'text-xl font-bold';
  const clipId = `maghribtube-flag-${size}`;

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* YouTube-shaped rounded play emblem colored with the Palestinian flag */}
      <svg
        aria-hidden="true"
        viewBox="0 0 48 34"
        className={`${iconCls} shrink-0 drop-shadow-sm`}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="0.75" y="0.75" width="46.5" height="32.5" rx="9" />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {/* Palestinian flag horizontal stripes */}
          <rect x="0" y="0" width="48" height="11.4" fill="#111111" />
          <rect x="0" y="11.3" width="48" height="11.4" fill="#FFFFFF" />
          <rect x="0" y="22.6" width="48" height="11.4" fill="#007A3D" />
          {/* Left hoist red triangle */}
          <polygon points="0,0 21,17 0,34" fill="#CE1126" />
        </g>

        {/* Crisp outer rim so black/white stripes read on both light and dark headers */}
        <rect
          x="0.75"
          y="0.75"
          width="46.5"
          height="32.5"
          rx="9"
          fill="none"
          stroke="rgba(161, 161, 170, 0.45)"
          strokeWidth="1.2"
        />

        {/* Subtle backing behind the play arrow so it contrasts over the white stripe */}
        <path
          d="M20.5 10.6L32 17L20.5 23.4V10.6Z"
          fill="#FFFFFF"
          stroke="#111111"
          strokeOpacity="0.65"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <div className="leading-none">
          <span
            className={`${lang === 'ar' ? 'font-arabesque' : 'font-display'} tracking-tight text-zinc-950 dark:text-white ${textCls}`}
          >
            {t.brandName}
          </span>
          {subtitle && (
            <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
