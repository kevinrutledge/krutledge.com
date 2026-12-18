interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 22 }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="var(--ink)"
        d="M1.6 4H8.4V5.2L6.9 5.5V14.2L15.4 5.3L14.1 5.1V4H20.1V5.2L18.5 5.4L11 13.5L19.8 26.5L21 26.8V28H14.5V26.8L15.7 26.5L8.2 15.9L6.9 17.2V26.5L8.4 26.8V28H1.6V26.8L3.1 26.5V5.5L1.6 5.2Z"
      />
      <path
        fill="var(--accent)"
        d="M21.4 4H22.8C27 4 29.6 6.4 29.6 10.4C29.6 14.3 27.1 16.7 23.1 17L29 26.5L30.4 26.8V28H23.2V26.8L24.4 26.5L14.6 14.3H21.8C24 14.3 25.1 12.7 25.1 10.3C25.1 7.7 23.8 5.9 21.5 5.9H19.6Z"
      />
    </svg>
  );
}
