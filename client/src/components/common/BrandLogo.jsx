import { Check } from 'lucide-react';

export function BrandLogo({ size = 'md', showTagline = false }) {
  const iconSize = size === 'sm' ? 'h-6 w-6' : 'h-7 w-7';
  const glyphSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const textSize = size === 'sm' ? 'text-[17px]' : 'text-[20px]';

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${iconSize} flex shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white`}
      >
        <Check className={glyphSize} strokeWidth={2.6} />
      </div>
      <div className="leading-tight">
        <span className={`${textSize} font-serif-editorial font-semibold tracking-tight text-[var(--ink)]`}>
          CommitMate
        </span>
        {showTagline && (
          <p className="text-xs text-[var(--muted)]">Never forget what matters.</p>
        )}
      </div>
    </div>
  );
}
