import { useState } from 'react';
import { ImageIcon } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
  fallbackTone?: 'navy' | 'mint' | 'sun';
}

const toneClasses: Record<'navy' | 'mint' | 'sun', string> = {
  navy: 'bg-gradient-to-br from-[#F0F5FA] to-[#DCE8F4] text-[#0B3568]',
  mint: 'bg-gradient-to-br from-[#EAF6F2] to-[#CBEAE0] text-[#0F6B5C]',
  sun: 'bg-gradient-to-br from-[#FFF6E3] to-[#F9E3B6] text-[#9A5B06]',
};

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackTone = 'navy',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 p-6 text-center ${toneClasses[fallbackTone]} ${className}`}
      >
        <ImageIcon className="w-8 h-8 opacity-60" aria-hidden="true" />
        <span className="font-display text-sm font-semibold">{fallbackTitle}</span>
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
    />
  );
}
