import { cn } from "@/lib/utils";

/**
 * تصویرسازی زنده‌ی هیرو (بدون وابستگی به عکس): سه سیلندر گاز، حلقه‌ی نارنجی
 * چرخان و درخشش. تا وقتی کارفرما عکس هیرو را از پنل نگذاشته جایگزین است و
 * عکس واقعی که بیاید جایش را می‌گیرد. حرکت‌ها با CSS و در
 * `prefers-reduced-motion` خاموش‌اند. رنگ‌های سیلندر بخشی از خود تصویرسازی‌اند
 * (آبی/نقره‌ای/سبز مثل رنگ‌کدهای رایج سیلندر)، نه پالت رابط.
 */

type Cylinder = {
  x: number;
  top: number;
  width: number;
  /** رنگ بدنه (روشن ← تیره) */
  body: [string, string, string];
  valve: string;
  label?: string;
};

const CYLINDERS: Cylinder[] = [
  {
    x: 70,
    top: 132,
    width: 112,
    body: ["#5aa9ff", "#1f6fe0", "#154aa6"],
    valve: "#e2b04a",
    label: "LPG",
  },
  {
    x: 232,
    top: 38,
    width: 124,
    body: ["#e6ebf2", "#aab4c3", "#6c7788"],
    valve: "#e2b04a",
  },
  {
    x: 402,
    top: 168,
    width: 104,
    body: ["#58c27d", "#1f8f4f", "#136a37"],
    valve: "#e2b04a",
  },
];

const BOTTOM = 398;

function CylinderShape({ cylinder, id }: { cylinder: Cylinder; id: string }) {
  const { x, top, width, body, valve, label } = cylinder;
  const right = x + width;
  const shoulder = top + 56;
  const neckW = 26;
  const cx = x + width / 2;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={body[2]} />
          <stop offset="0.28" stopColor={body[0]} />
          <stop offset="0.62" stopColor={body[1]} />
          <stop offset="1" stopColor={body[2]} />
        </linearGradient>
      </defs>
      {/* بدنه + شانه‌ی گرد */}
      <path
        d={`M${x} ${BOTTOM} V${shoulder + 8} Q${x} ${top + 18} ${cx - neckW / 2} ${top + 14} H${cx + neckW / 2} Q${right} ${top + 18} ${right} ${shoulder + 8} V${BOTTOM} Z`}
        fill={`url(#${id}-body)`}
      />
      {/* پایه */}
      <rect
        x={x - 6}
        y={BOTTOM - 4}
        width={width + 12}
        height="14"
        rx="4"
        fill="#2b3447"
      />
      {/* گردن و شیر */}
      <rect
        x={cx - neckW / 2}
        y={top - 8}
        width={neckW}
        height="26"
        rx="5"
        fill={valve}
      />
      <rect
        x={cx - 9}
        y={top - 22}
        width="18"
        height="16"
        rx="4"
        fill={valve}
      />
      <rect
        x={cx - 22}
        y={top - 30}
        width="44"
        height="8"
        rx="4"
        fill={valve}
        opacity="0.9"
      />
      {/* نوار برچسب */}
      <rect
        x={x}
        y={shoulder + 56}
        width={width}
        height="58"
        fill="#0a1220"
        opacity="0.28"
      />
      {label ? (
        <text
          x={cx}
          y={shoulder + 96}
          textAnchor="middle"
          fontSize="30"
          fontWeight="800"
          fill="#ffffff"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          {label}
        </text>
      ) : null}
      {/* برق کناری */}
      <rect
        x={x + width * 0.14}
        y={shoulder + 14}
        width="7"
        height={BOTTOM - shoulder - 40}
        rx="3.5"
        fill="#ffffff"
        opacity="0.22"
      />
    </g>
  );
}

export function HeroArt({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative mx-auto aspect-[6/5] w-full max-w-[560px]",
        className,
      )}
      aria-hidden
    >
      {/* درخشش پشت سیلندرها */}
      <div className="absolute inset-[8%] animate-[glow-pulse_4s_ease-in-out_infinite] rounded-full bg-brand/20 blur-3xl" />
      <svg
        viewBox="0 0 576 480"
        className="relative h-full w-full overflow-visible"
        focusable="false"
      >
        {/* حلقه‌های نارنجی: چرخان (نقطه‌چین) + کمان ثابت پررنگ */}
        <g
          style={{
            transformOrigin: "288px 240px",
            animation: "ring-spin 40s linear infinite",
          }}
        >
          <circle
            cx="288"
            cy="240"
            r="214"
            fill="none"
            stroke="var(--color-brand)"
            strokeWidth="1.5"
            strokeDasharray="3 11"
            opacity="0.7"
          />
        </g>
        <path
          d="M 458 70 A 214 214 0 0 1 498 296"
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 90 392 A 214 214 0 0 1 70 250"
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.6"
        />
        {/* کف: بیضی سایه */}
        <ellipse
          cx="288"
          cy="416"
          rx="250"
          ry="14"
          fill="#000000"
          opacity="0.35"
        />
        {/* سیلندرها با شناوری آرام و ناهمزمان */}
        {CYLINDERS.map((cylinder, index) => (
          <g
            key={cylinder.x}
            style={{
              animation: `float-y ${6 + index}s ease-in-out ${index * 0.8}s infinite`,
            }}
          >
            <CylinderShape cylinder={cylinder} id={`hero-cyl-${index}`} />
          </g>
        ))}
      </svg>
    </div>
  );
}
