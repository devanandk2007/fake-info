import React, { useState } from 'react';

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackLabel?: string;
  icon?: React.ReactNode;
}

export function ImageWithFallback({
  src,
  alt,
  fallbackLabel,
  icon,
  className = '',
  ...rest
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0A0B0F] via-[#13182A] to-[#1E1B4B] text-white/80 p-6 ${className}`}
      >
        {icon && <div className="mb-2 opacity-75">{icon}</div>}
        {fallbackLabel && (
          <span className="text-xs font-medium tracking-wide text-white/70 text-center">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
}
