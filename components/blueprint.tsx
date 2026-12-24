// The buildings of the 3D city, but only their outlines: seen from above, and tilted like a drawing on a desk.
const buildings = [
  [-0.55, -0.35, 1.3, 1.1], [1, -0.75, 1, 1.4], [0.75, 0.85, 1.4, 0.9], [-0.9, 1.15, 1, 1], [-2.1, -0.4, 0.9, 1.5], [-2.2, 1.35, 1.1, 0.8],
  [2.35, 0.1, 0.9, 1], [0.35, -2.3, 1.6, 0.9], [2.3, -1.9, 1.1, 1.1], [-1.7, -2.2, 1.2, 1], [2.4, 1.7, 1.1, 0.9], [0.6, 2.35, 1.2, 0.8],
]; // the middle (x, y), the width and the depth

export function Blueprint({ isQuiet }: { isQuiet: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 -z-10 overflow-hidden text-[#1848be] dark:text-[#c9d8ff] ${isQuiet ? "opacity-60" : "bg-[#f4f7fd] dark:bg-[#0b1a44]"}`}
    >
      <svg
        viewBox="-6 -6 12 12"
        preserveAspectRatio="xMidYMid slice"
        stroke="currentColor"
        fill="none"
        className="absolute -inset-[35%] h-[170%] w-[170%] opacity-30 max-md:opacity-20"
        style={{ transform: "perspective(1600px) rotateX(52deg) rotateZ(-34deg)" }}
      >
        {Array.from({ length: 97 }, (_, i) => (
          <path key={i} d={`M${i / 8 - 6} -6V6M-6 ${i / 8 - 6}H6`} strokeWidth={i % 8 ? 0.004 : 0.009} opacity={i % 8 ? 0.35 : 0.5} />
        ))}
        {[-1.45, 0.25, 1.75].map((x) => <path key={x} d={`M${x} -6V6`} strokeWidth="0.014" strokeDasharray="0.11 0.06" />)}
        {buildings.map(([x, y, width, depth], i) => (
          <g key={i} className="ink" style={{ animationDelay: `${i * 0.13}s` }}>
            <rect pathLength="1" x={x - width / 2} y={y - depth / 2} width={width} height={depth} strokeWidth="0.03" />
            <rect pathLength="1" x={x - width / 2 - 0.06} y={y - depth / 2 - 0.06} width={width + 0.12} height={depth + 0.12} strokeWidth="0.01" />
            <path pathLength="1" d={`M${x - width / 2} ${y + depth / 2 + 0.18}h${width}`} strokeWidth="0.01" />
          </g>
        ))}
      </svg>
      {/* The lines fade away behind the words. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_35%,transparent_15%,var(--background)_80%)]" />
    </div>
  );
}
