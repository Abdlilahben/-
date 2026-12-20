import React, { useState } from 'react';
import { Play } from 'lucide-react';

interface VideoThumbnailProps {
  src: string;
  variant?: string;
  title: string;
  duration: string;
  category?: string;
  aspect?: 'video' | 'short';
  progressPercent?: number;
  className?: string;
}

const EDITORIAL_STYLES: Record<
  string,
  { bg: string; accent: string; secondary: string; pattern: 'waves' | 'grid' | 'rings' | 'lines' }
> = {
  'editorial-crimson': {
    bg: 'from-[#1F0B12] via-[#2C101A] to-[#0D0F14]',
    accent: '#E11D48',
    secondary: '#FB7185',
    pattern: 'rings',
  },
  'editorial-cobalt': {
    bg: 'from-[#0B1426] via-[#12203E] to-[#0D0F14]',
    accent: '#3B82F6',
    secondary: '#93C5FD',
    pattern: 'grid',
  },
  'editorial-emerald': {
    bg: 'from-[#081C16] via-[#0F2F25] to-[#0B0F12]',
    accent: '#10B981',
    secondary: '#6EE7B7',
    pattern: 'waves',
  },
  'editorial-amber': {
    bg: 'from-[#1F1508] via-[#31210C] to-[#0E0F12]',
    accent: '#F59E0B',
    secondary: '#FCD34D',
    pattern: 'lines',
  },
};

export const VideoThumbnail: React.FC<VideoThumbnailProps> = ({
  src,
  variant = 'photo',
  title,
  duration,
  category,
  aspect = 'video',
  progressPercent = 0,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(src) && !imgError;
  const style = EDITORIAL_STYLES[variant] || EDITORIAL_STYLES['editorial-emerald'];

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-zinc-200 dark:bg-zinc-900 select-none ${
        aspect === 'short' ? 'aspect-[9/16]' : 'aspect-video'
      } ${className}`}
    >
      {showImage ? (
        <img
          src={src}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-br ${style.bg} relative flex flex-col justify-between p-4 text-white`}
        >
          {/* Decorative geometric SVG art */}
          <svg
            aria-hidden="true"
            className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
            viewBox="0 0 400 225"
            preserveAspectRatio="xMidYMid slice"
          >
            {style.pattern === 'rings' && (
              <>
                <circle cx="85" cy="112" r="55" fill="none" stroke={style.accent} strokeWidth="1.5" />
                <circle cx="85" cy="112" r="95" fill="none" stroke={style.secondary} strokeWidth="1" strokeDasharray="6 6" />
                <circle cx="85" cy="112" r="140" fill="none" stroke={style.accent} strokeWidth="0.8" />
              </>
            )}
            {style.pattern === 'grid' && (
              <>
                {[40, 90, 140, 190, 240, 290, 340].map((x) => (
                  <line key={x} x1={x} y1="0" x2={x} y2="225" stroke={style.secondary} strokeWidth="0.6" />
                ))}
                {[35, 80, 125, 170].map((y) => (
                  <line key={y} x1="0" y1={y} x2="400" y2={y} stroke={style.accent} strokeWidth="0.6" />
                ))}
                <circle cx="110" cy="95" r="24" fill={style.accent} fillOpacity="0.35" />
              </>
            )}
            {style.pattern === 'waves' && (
              <>
                <path d="M0 150 Q100 90 200 140 T400 120" fill="none" stroke={style.accent} strokeWidth="2" />
                <path d="M0 175 Q110 115 215 165 T400 145" fill="none" stroke={style.secondary} strokeWidth="1.2" />
                <path d="M0 125 Q90 70 190 115 T400 95" fill="none" stroke={style.secondary} strokeWidth="0.9" />
              </>
            )}
            {style.pattern === 'lines' && (
              <>
                {[0, 45, 90, 135, 180, 225, 270].map((offset) => (
                  <line
                    key={offset}
                    x1={offset}
                    y1="0"
                    x2={offset + 140}
                    y2="225"
                    stroke={style.accent}
                    strokeWidth="1"
                  />
                ))}
              </>
            )}
          </svg>

          <div className="relative z-10 text-xs font-medium text-white/75 tracking-wide">
            {category || 'مغربتيوب'}
          </div>
          <div className="relative z-10 max-w-[92%]">
            <p className="font-display font-bold text-base sm:text-lg leading-snug line-clamp-2 text-white drop-shadow-sm">
              {title}
            </p>
          </div>
        </div>
      )}

      {/* Subtle hover play cue */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-center justify-center pointer-events-none">
        <div className="w-11 h-11 rounded-full bg-black/65 text-white flex items-center justify-center opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200">
          <Play className="w-5 h-5 fill-current ms-0.5" />
        </div>
      </div>

      {/* Duration stamp */}
      {duration && (
        <span
          dir="ltr"
          className="absolute bottom-2 start-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-mono tabular-nums leading-none"
        >
          {duration}
        </span>
      )}

      {/* Watch progress bar */}
      {progressPercent > 0 && (
        <div className="absolute bottom-0 inset-x-0 h-1 bg-white/25">
          <div
            className="h-full bg-red-500 transition-all"
            style={{ width: `${Math.min(100, Math.max(2, progressPercent))}%` }}
          />
        </div>
      )}
    </div>
  );
};
