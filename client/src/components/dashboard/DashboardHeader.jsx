function getDynamicGreeting(timezone) {
  let hour = new Date().getHours();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      timeZone: timezone || 'Asia/Kolkata',
    }).formatToParts(new Date());
    const hourPart = parts.find((p) => p.type === 'hour');
    if (hourPart) hour = Number(hourPart.value);
  } catch {
    // Fallback to local hour
  }

  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getDynamicDateParts(timezone) {
  const now = new Date();
  try {
    const tz = timezone || 'Asia/Kolkata';
    const weekday = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      timeZone: tz,
    }).format(now);
    const day = new Intl.DateTimeFormat('en-US', {
      day: 'numeric',
      timeZone: tz,
    }).format(now);
    const month = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      timeZone: tz,
    }).format(now);
    return { weekday, dateText: `${day} ${month}` };
  } catch {
    return {
      weekday: now.toLocaleDateString('en-US', { weekday: 'long' }),
      dateText: `${now.getDate()} ${now.toLocaleDateString('en-US', { month: 'long' })}`,
    };
  }
}

export function DashboardHeader({
  firstName,
  timezone,
  titleOverride = null,
  subtitleOverride = null,
}) {
  const greeting = getDynamicGreeting(timezone);
  const { weekday, dateText } = getDynamicDateParts(timezone);

  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-serif-editorial text-[30px] font-medium leading-tight tracking-tight text-[var(--ink)] sm:text-[36px]">
          {titleOverride || (firstName ? `${greeting}, ${firstName}` : greeting)}
        </h1>
        <p className="mt-1 text-[14px] text-[var(--muted)]">
          {subtitleOverride || "Keep going. You're doing great!"}
        </p>
      </div>

      <div className="text-left sm:text-right">
        <p className="font-serif-editorial text-[26px] font-medium leading-tight text-[var(--ink)] sm:text-[30px]">
          {weekday}
        </p>
        <p className="mt-0.5 text-[13.5px] text-[var(--muted)]">{dateText}</p>
      </div>
    </header>
  );
}
