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
    title: 'Text & Voice Ready',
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
    <div className="min-h-screen bg-[#FAFAF8] lg:grid lg:grid-cols-12">
      {/* Left Brand Panel (Desktop) */}
      <aside className="hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:border-r lg:border-[#EAEAEA] lg:bg-[#FAFAF8] lg:p-12">
        <div>
          <BrandLogo showTagline />
          <div className="mt-14 max-w-md space-y-4">
            <h1 className="text-3xl font-semibold tracking-tight text-[#242424]">
              A calm, dependable home for every commitment.
            </h1>
            <p className="text-base leading-relaxed text-[#6B6B6B]">
              Keep track of tasks, meetings, appointments, and personal events without the clutter
              of complex project boards.
            </p>
          </div>

          <div className="mt-10 grid gap-5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF0FA] text-[#5558C9]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#242424]">{item.title}</h2>
                    <p className="mt-0.5 text-sm text-[#6B6B6B]">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-[#8C8C8C]">
          CommitMate &middot; Universal personal commitment &amp; reminder manager
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#FFFFFF] px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <BrandLogo showTagline />
          </div>

          <div className="rounded-xl border border-[#EAEAEA] bg-[#FFFFFF] p-7 sm:p-9">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-[#242424]">{title}</h2>
              {subtitle && <p className="mt-1.5 text-sm text-[#6B6B6B]">{subtitle}</p>}
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
