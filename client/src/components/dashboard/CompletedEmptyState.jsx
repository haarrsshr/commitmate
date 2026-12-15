export function CompletedEmptyState({ allDoneToday = true }) {
  return (
    <section
      aria-label="Daily completion reflection"
      className="flex flex-col items-center justify-center py-4 text-center lg:border-l lg:border-[var(--line)] lg:pl-10"
    >
      <h3 className="font-serif-editorial text-[21px] italic font-normal text-[var(--ink)]">
        Aaj kuch pending nahi. Chai?
      </h3>

      {/* Minimal monochrome editorial tea cup line-art */}
      <svg
        viewBox="0 0 120 84"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="my-4 h-20 w-28 text-[var(--ink)]"
      >
        {/* Steam */}
        <path
          d="M49 20C47 16 51 12 49 8"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M58 18C56 14 60 10 58 6"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M67 20C65 16 69 12 67 8"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Accent rays */}
        <path
          d="M84 22L91 17M87 28L95 27M85 35L92 38"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Cup body */}
        <path
          d="M36 30H78V45C78 56.5 68.6 65 57 65C45.4 65 36 56.5 36 45V30Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Tea surface */}
        <ellipse
          cx="57"
          cy="30"
          rx="21"
          ry="4.2"
          fill="var(--surface)"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M41 31.5C46 33 68 33 73 31.5"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.6"
        />
        {/* Handle */}
        <path
          d="M78 35H82.5C86.6 35 89.5 38 89.5 42C89.5 46 86.6 49 82.5 49H77.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Saucer */}
        <path
          d="M27 65C32 71 82 71 87 65"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="57"
          cy="66.5"
          rx="31"
          ry="5.5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>

      <p className="text-[12.5px] text-[var(--muted)]">
        {allDoneToday
          ? "You've completed all your commitments for today!"
          : 'Finish your remaining tasks for a quiet chai break.'}
      </p>
    </section>
  );
}
