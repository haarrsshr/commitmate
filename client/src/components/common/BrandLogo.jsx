import { Check } from 'lucide-react';

export function BrandLogo({ size = 'md', showTagline = false, compact = false }) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const glyphSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const textSize = size === 'sm' ? 'text-[17px]' : 'text-[19px]';

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${iconSize} flex shrink-0 items-center justify-center rounded-full border-[1.75px] border-[var(--accent)] text-[var(--accent)]`}
      >
        <Check className={glyphSize} strokeWidth={2.4} />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span
            className={`${textSize} font-serif-editorial font-semibold tracking-tight text-[var(--ink)]`}
          >
            CommitMate
          </span>
          {showTagline && (
            <p className="text-[11px] text-[var(--muted)]">Never forget what matters.</p>
          )}
        </div>
      )}
    </div>
  );
}
