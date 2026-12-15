import { Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function LoadingScreen({ message = 'Loading your workspace...' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4">
      <div className="flex flex-col items-center gap-4 rounded-lg border border-[var(--line)] bg-[var(--sidebar-bg)] px-10 py-8">
        <BrandLogo showTagline />
        <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
