import React, { useState } from 'react';

interface ChannelAvatarProps {
  name: string;
  initials: string;
  color: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ChannelAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
  xl: 'w-20 h-20 text-2xl',
};

export const ChannelAvatar: React.FC<ChannelAvatarProps> = ({
  name,
  initials,
  color,
  avatarUrl,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      style={{ backgroundColor: color || '#E11D48' }}
      className={`${SIZE_CLASSES[size]} rounded-full text-white font-display font-semibold flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {initials || name.slice(0, 2)}
    </div>
  );
};
