import { BellRing, Globe2, Mic, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';

const HIGHLIGHTS = [
  {
    icon: Globe2,
    title: 'English, Hindi & Hinglish',
    description: 'Write or speak naturally in the language you think in.',
  },
  {
    icon: Mic,
    title: 'Text & Voice Capture',
    description: 'Capture tasks, meetings, appointments, and events effortlessly.',
  },
  {
    icon: BellRing,
    title: 'Reliable Email Reminders',
    description: 'Timely reminders delivered straight to your registered inbox.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Free Forever',
    description: 'Built on open-source standards with secure session protection.',
  },
];

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="paper-grain min-h-screen bg-[var(--bg)] lg:grid lg:grid-cols-12">
      {/* Left Editorial Panel */}
      <aside className="hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:border-r lg:border-[var(--line)] lg:bg-[var(--surface)] lg:p-12">
        <div>
          <BrandLogo showTagline />
          <div className="mt-14 max-w-md space-y-4">
            <h1 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)]">
              A calm, dependable home for every commitment.
            </h1>
            <p className="text-[15px] leading-relaxed text-[var(--muted)]">
              Keep track of tasks, meetings, appointments, and personal events like a quiet paper
              diary—without the clutter.
            </p>
          </div>

          <div className="mt-10 grid gap-5 border-t border-[var(--line)] pt-8">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.9} />
                  <div>
                    <h2 className="text-sm font-medium text-[var(--ink)]">{item.title}</h2>
                    <p className="mt-0.5 text-[13px] text-[var(--muted)]">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-[var(--muted)]">
          CommitMate &middot; Personal commitment &amp; reminder manager
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <BrandLogo showTagline />
          </div>

          <div className="rounded-[6px] border border-[var(--line)] bg-[var(--surface)]/55 p-7 sm:p-9">
            <div className="mb-6 border-b border-[var(--line)] pb-4">
              <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--ink)]">
                {title}
              </h2>
              {subtitle && <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>}
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
