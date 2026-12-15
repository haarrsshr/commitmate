export function CompletedEmptyState({ allDoneToday = true }) {
  return (
    <section
      aria-label="Daily completion reflection"
      className="flex flex-col items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--sidebar-bg)]/60 px-6 py-7 text-center"
    >
      {/* Monochrome tea cup with subtle sage leaf sprig */}
      <svg
        viewBox="0 0 140 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-3 h-20 w-28"
      >
        {/* Steam */}
        <path
          d="M54 24C52 19 56 15 54 10"
          stroke="var(--subtle)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M64 22C62 17 66 13 64 8"
          stroke="var(--subtle)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M74 24C72 19 76 15 74 10"
          stroke="var(--subtle)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Sage leaf sprig */}
        <path
          d="M90 58C97 46 104 34 112 24"
          stroke="var(--accent)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M97 47C102 44 106 46 105 51C101 52 98 50 97 47Z"
          fill="var(--accent)"
          opacity="0.85"
        />
        <path
          d="M103 37C108 34 112 36 111 41C107 42 104 40 103 37Z"
          fill="var(--accent)"
          opacity="0.85"
        />
        <path
          d="M95 40C91 36 93 32 98 33C99 37 97 39 95 40Z"
          fill="var(--accent)"
          opacity="0.7"
        />

        {/* Cup body */}
        <path
          d="M40 34H84V51C84 63 74 72 62 72C50 72 40 63 40 51V34Z"
          fill="var(--bg)"
          stroke="var(--ink)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Tea surface */}
        <ellipse
          cx="62"
          cy="34"
          rx="22"
          ry="4.5"
          fill="var(--surface)"
          stroke="var(--ink)"
          strokeWidth="1.4"
        />
        <ellipse cx="62" cy="34.5" rx="16" ry="2.5" fill="var(--ink)" opacity="0.75" />
        {/* Handle */}
        <path
          d="M84 40H88.5C92.5 40 95.5 43 95.5 47C95.5 51 92.5 54 88.5 54H83.5"
          stroke="var(--ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Saucer */}
        <ellipse
          cx="62"
          cy="73.5"
          rx="34"
          ry="5.5"
          fill="var(--bg)"
          stroke="var(--ink)"
          strokeWidth="1.4"
        />
      </svg>

      <h3 className="font-serif-editorial text-[20px] font-medium text-[var(--ink)]">
        Aaj kuch pending nahi. Chai?
      </h3>
      <p className="mt-1.5 text-[12.5px] text-[var(--muted)]">
        {allDoneToday
          ? "You've completed all your commitments for today!"
          : 'Clear your remaining tasks for a quiet chai break.'}
      </p>
    </section>
  );
}
