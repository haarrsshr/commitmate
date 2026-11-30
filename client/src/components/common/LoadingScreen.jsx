import { Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function LoadingScreen({ message = 'Restoring your workspace...' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="flex flex-col items-center gap-5 rounded-2xl border border-slate-200/80 bg-white px-10 py-9 shadow-sm">
        <BrandLogo />
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
