import { Check } from 'lucide-react';

export function BrandLogo({ size = 'md', showTagline = false }) {
  const iconSize = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-8 w-8 rounded-lg';
  const glyphSize = size === 'sm' ? 'h-4 w-4' : 'h-4.5 w-4.5';
  const textSize = size === 'sm' ? 'text-[15px]' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${iconSize} flex items-center justify-center bg-[#5558C9] text-white`}
      >
        <Check className={glyphSize} strokeWidth={2.5} />
      </div>
      <div className="leading-tight">
        <span className={`${textSize} font-semibold tracking-tight text-[#242424]`}>
          CommitMate
        </span>
        {showTagline && (
          <p className="text-xs font-normal text-[#6B6B6B]">Never forget what matters.</p>
        )}
      </div>
    </div>
  );
}
