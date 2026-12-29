export default function BrandMark({ className = "brand-mark", size = 36, title = "St. John's Hackathon Club" }) {
  return (
    <img
      className={className}
      src="/icon.svg"
      width={size}
      height={size}
      alt={title}
      decoding="async"
      draggable={false}
      style={{ display: "block", width: size, height: size, objectFit: "contain", imageRendering: "auto", border: 0, borderRadius: 0, padding: 0 }}
    />
  );
}
