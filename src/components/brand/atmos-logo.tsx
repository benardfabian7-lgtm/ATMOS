interface AtmosLogoProps {
  className?: string;
  title?: string;
}

export function AtmosLogo({ className, title = "ATMOS" }: AtmosLogoProps) {
  return (
    <svg
      aria-label={title}
      className={className}
      fill="none"
      role="img"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M24 7.5 8.5 40h6.2L24 20.4 33.3 40h6.2L24 7.5Z"
        fill="currentColor"
      />
      <path
        d="M13.2 29.4c3.4-2.1 6.7-2.1 10.1 0 3.3 2.1 6.7 2.1 10.1 0"
        stroke="#B3C49F"
        strokeLinecap="round"
        strokeWidth="2.4"
      />
      <path
        d="M17.2 11.7c2-1.6 4.3-2.4 6.8-2.4s4.8.8 6.8 2.4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeOpacity=".7"
        strokeWidth="1.5"
      />
    </svg>
  );
}
