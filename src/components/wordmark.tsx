// The navbar wordmark: the logo stands in as the first letter of "AMPM Engineering".
// A small-size cut of the logo: thicker lines (a stroke in the fill's gradient) and the darker half of the
// gradient, as the full-size logo's hairlines and pale end vanish at this size. Sized in em to the capital height.
// gradientId must be unique per instance on the page.
export function Wordmark({ gradientId }: { gradientId: string }) {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 322.16 247.15"
        overflow="visible"
        className="mr-[0.12em] inline-block h-[0.72em] w-auto align-baseline"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="123.57" x2="322.16" y2="123.57" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#21478b" />
            <stop offset="1" stopColor="#4777b1" />
          </linearGradient>
        </defs>
        <g fill={`url(#${gradientId})`} stroke={`url(#${gradientId})`} strokeWidth="24" strokeLinejoin="round">
          <polyline points="155.6 28.48 155.6 247.13 166.56 247.13 166.56 28.48 166.56 28.48 309.07 247.13 322.16 247.15 321.12 245.55 161.08 0 0 247.15 13.09 247.13 86.56 134.41 86.57 134.39 87.42 134.39 150.66 134.39 150.66 123.43 94.57 123.43 93.72 123.43 155.6 28.48" />
          <path d="M171.91,193.01v-10.96c13.1,0,23.76-10.66,23.76-23.76s-10.66-23.76-23.76-23.76v-10.96c19.14,0,34.72,15.58,34.72,34.72s-15.58,34.72-34.72,34.72Z" />
        </g>
      </svg>
      MPM Engineering
    </>
  );
}

export const wordmarkText =
  "block font-brand text-[clamp(14px,4.1vw,17px)] leading-none font-semibold tracking-[-0.015em] whitespace-nowrap md:text-[18px]";
