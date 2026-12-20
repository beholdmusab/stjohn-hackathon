export default function BrandMark({ className = "brand-mark", size = 36, title = "St. John's Hackathon Club" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="28" cy="36" r="21.5" fill="#FFFEFA" stroke="#171716" strokeWidth="2.4" />
      <text
        x="28"
        y="41.5"
        textAnchor="middle"
        fontFamily="'Space Grotesk','DM Sans',Arial,sans-serif"
        fontSize="15"
        fontWeight="700"
        letterSpacing="0.2"
        fill="#171716"
      >
        STJ
      </text>
      <rect x="43" y="7" width="15" height="15" rx="1.5" fill="#F36F43" />
      <path d="M50.5 10.8v7.4M46.8 14.5h7.4" stroke="#171716" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  );
}
