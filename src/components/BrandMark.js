export default function BrandMark({ className = "brand-mark", size = 36, title = "St. John's Hackathon Club" }) {
  return (
    <img
      className={className}
      src="/icon.png"
      width={size}
      height={size}
      alt={title}
      style={{ display: "block", objectFit: "contain" }}
    />
  );
}
