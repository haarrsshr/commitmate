import { Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function LoadingScreen({ message = 'Opening your diary...' }) {
  return (
    <div className="paper-grain flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4">
      <div className="flex flex-col items-center gap-4 border border-[var(--line)] bg-[var(--surface)] px-10 py-8 rounded-md">
        <BrandLogo />
        <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
