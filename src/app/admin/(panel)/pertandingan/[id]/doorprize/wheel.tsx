const palette = [
  { fill: "#FF6600", text: "#0B0C0E" },
  { fill: "#FAFAF7", text: "#0B0C0E" },
  { fill: "#2C3036", text: "#FAFAF7" },
  { fill: "#A3A8B0", text: "#0B0C0E" },
] as const;

/** Neighbours never share a color, including the last slice next to the first */
const colorOf = (index: number, count: number) => palette[index === count - 1 && count % 3 === 1 && count > 1 ? 3 : index % 3]!;

const point = (angle: number, radius: number) => {
  const radians = ((angle - 90) * Math.PI) / 180;
  return `${(radius * Math.cos(radians)).toFixed(3)} ${(radius * Math.sin(radians)).toFixed(3)}`;
};

/** Spin wheel drawn with SVG. The pointer is at the top; rotation is in degrees. */
export function Wheel({ names, rotation, spinMs, highlight }: { names: string[]; rotation: number; spinMs: number; highlight: number | null }) {
  const count = names.length;
  const slice = 360 / Math.max(count, 1);
  const fontSize = Math.min(8, Math.max(2.4, 230 / Math.max(count, 1)));
  const maxLetters = Math.floor(66 / (fontSize * 0.56));

  return (
    <div className="relative mx-auto w-full max-w-[min(100%,78svh)]">
      <svg viewBox="-104 -104 208 208" className="block w-full" role="img" aria-label={count > 0 ? `Roda berisi ${count} nama` : "Roda kosong"}>
        <g
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinMs > 0 ? `transform ${spinMs}ms cubic-bezier(0.12, 0.7, 0.1, 1)` : "none",
          }}
          className="motion-reduce:!transition-none"
        >
          <circle r="100" fill={count > 0 ? palette[0].fill : "#2C3036"} />
          {names.map((name, index) => {
            const start = index * slice;
            const color = colorOf(index, count);
            const label = name.length > maxLetters ? `${name.slice(0, maxLetters - 1)}…` : name;
            return (
              <g key={index} opacity={highlight !== null && highlight !== index ? 0.35 : 1}>
                {count > 1 && (
                  <path d={`M0 0 L${point(start, 100)} A100 100 0 ${slice > 180 ? 1 : 0} 1 ${point(start + slice, 100)} Z`} fill={color.fill} stroke="#0B0C0E" strokeWidth="0.4" />
                )}
                <text
                  transform={`rotate(${start + slice / 2 - 90}) translate(86 0)`}
                  textAnchor="end"
                  dominantBaseline="central"
                  fontSize={fontSize}
                  fontWeight="700"
                  fill={color.text}
                >
                  {label}
                </text>
              </g>
            );
          })}
          <circle r="100" fill="none" stroke="#FAFAF7" strokeWidth="2" />
        </g>
        <circle r="15" fill="#0B0C0E" stroke="#FAFAF7" strokeWidth="2" />
        <path d="M-7 -104 L7 -104 L0 -88 Z" fill="#FAFAF7" stroke="#0B0C0E" strokeWidth="1.2" />
      </svg>
    </div>
  );
}
