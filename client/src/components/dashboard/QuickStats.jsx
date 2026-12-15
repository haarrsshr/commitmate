import { CheckCircle2 } from 'lucide-react';

export function QuickStats({ total = 0, completed = 0, overdue = 0 }) {
  return (
    <section
      aria-label="Quick Stats"
      className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-6"
    >
      <h3 className="font-serif-editorial text-[19px] font-medium text-[var(--ink)]">
        Quick Stats
      </h3>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div>
          <p className="font-serif-editorial text-[28px] font-medium leading-none text-[var(--ink)]">
            {total}
          </p>
          <p className="mt-1.5 text-[12px] text-[var(--muted)]">Total</p>
        </div>

        <div>
          <p className="font-serif-editorial text-[28px] font-medium leading-none text-[var(--success)]">
            {completed}
          </p>
          <p className="mt-1.5 text-[12px] text-[var(--muted)]">Completed</p>
        </div>

        <div>
          <p className="font-serif-editorial text-[28px] font-medium leading-none text-[var(--danger)]">
            {overdue}
          </p>
          <p className="mt-1.5 text-[12px] text-[var(--muted)]">Overdue</p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-center gap-2 border-t border-[var(--line)] pt-3.5 text-[12.5px] text-[var(--muted)]">
        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span>
          {overdue > 0
            ? `${overdue} commitment${overdue === 1 ? '' : 's'} past due`
            : "You're on track!"}
        </span>
      </div>
    </section>
  );
}
