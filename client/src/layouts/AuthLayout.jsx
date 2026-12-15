import { BrandLogo } from '../components/common/BrandLogo';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <BrandLogo showTagline />
        </div>

        <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--ink)]">
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
