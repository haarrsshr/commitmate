import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const STYLES = {
  error: {
    container: 'border-[var(--accent)]/40 bg-[var(--accent)]/8 text-[var(--accent)]',
    icon: AlertCircle,
  },
  success: {
    container: 'border-[var(--success)]/40 bg-[var(--success)]/10 text-[var(--success)]',
    icon: CheckCircle2,
  },
  info: {
    container: 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]',
    icon: Info,
  },
};

export function AlertBanner({ variant = 'error', message }) {
  if (!message) return null;

  const style = STYLES[variant] || STYLES.error;
  const Icon = style.icon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-[5px] border px-3.5 py-2.5 text-[13px] ${style.container}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="leading-snug">{message}</span>
    </div>
  );
}
