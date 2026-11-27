/** Original line art drawn in code. No photographs, no third party marks. */
import type { ItemClass } from "@crossbearing/core";

export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="none" stroke="var(--ink)" strokeWidth="2.5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1="32" y1="3" x2="32" y2={a % 90 === 0 ? 10 : 7} stroke="var(--ink)" strokeWidth="2" transform={`rotate(${a} 32 32)`} />
      ))}
      <line x1="9" y1="48" x2="52" y2="18" stroke="var(--ember)" strokeWidth="3.5" />
      <line x1="12" y1="15" x2="55" y2="49" stroke="var(--tide)" strokeWidth="3.5" />
      <circle cx="32.6" cy="31.6" r="6" fill="var(--chart)" stroke="var(--ink)" strokeWidth="2.5" />
    </svg>
  );
}

/** The large ring behind the hero. `aim` swings both bearing lines toward a card. */
export function Compass({ aim = 0 }: { aim?: number }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <svg className="compass" viewBox="-300 -300 600 600" aria-hidden="true">
      <g className="compass-ring">
        <circle r="280" fill="none" stroke="var(--hairline)" strokeWidth="1.5" />
        <circle r="232" fill="none" stroke="var(--hairline)" />
        <circle r="150" fill="none" stroke="var(--hairline)" strokeDasharray="2 7" />
        {ticks.map((a) => (
          <line key={a} y1="-280" y2={a % 30 === 0 ? -258 : -270} stroke="var(--ink)" strokeOpacity={a % 30 === 0 ? 0.35 : 0.18} transform={`rotate(${a})`} />
        ))}
        {[45, 135, 225, 315].map((a) => (
          <text key={a} className="compass-deg" y="-240" textAnchor="middle" transform={`rotate(${a})`}>
            {String(a).padStart(3, "0")}°
          </text>
        ))}
      </g>
      <g className="compass-lines" style={{ transform: `rotate(${aim}deg)` }}>
        <line x1="-268" y1="118" x2="268" y2="-118" stroke="var(--ember)" strokeWidth="2.5" />
        <line x1="-248" y1="-150" x2="248" y2="150" stroke="var(--tide)" strokeWidth="2.5" />
        <circle r="11" fill="var(--chart)" stroke="var(--ink)" strokeWidth="2.5" />
        <circle r="2.5" fill="var(--ink)" />
      </g>
    </svg>
  );
}

function Body({ kind }: { kind: ItemClass }) {
  const ink = "var(--ink)";
  const line = { fill: "none", stroke: ink, strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (kind === "liferaft")
    return (
      <g {...line}>
        <rect x="26" y="38" width="148" height="58" rx="28" fill="var(--chart)" />
        <path d="M66 38v58M134 38v58" />
        <path d="M34 102h132l-8 12H42z" />
        <path d="M26 67h-12M174 67h12" />
      </g>
    );
  if (kind === "extinguisher")
    return (
      <g {...line}>
        <rect x="76" y="36" width="48" height="80" rx="16" fill="var(--chart)" />
        <path d="M88 36v-9h24v9M92 27l-18-8M108 22h22l6 8" />
        <path d="M74 19c-22 6-26 36-16 62" />
        <rect x="84" y="62" width="32" height="26" />
      </g>
    );
  if (kind === "hru")
    return (
      <g {...line}>
        <circle cx="100" cy="68" r="34" fill="var(--chart)" />
        <circle cx="100" cy="68" r="14" />
        <path d="M100 34V14M100 102v18M66 68H36M134 68h30" />
        <path d="M36 54v28M164 54v28" />
      </g>
    );
  if (kind === "epirb")
    return (
      <g {...line}>
        <rect x="74" y="52" width="52" height="64" rx="12" fill="var(--chart)" />
        <path d="M100 52V12M100 12l-6 8M100 12l6 8" />
        <circle cx="100" cy="70" r="7" />
        <path d="M66 34a44 44 0 0 1 14-18M134 34a44 44 0 0 0-14-18M84 96h32" />
      </g>
    );
  if (kind === "pyrotechnic")
    return (
      <g {...line}>
        <rect x="82" y="40" width="36" height="76" rx="6" fill="var(--chart)" />
        <path d="M82 58h36M82 98h36M92 40V28h16v12" />
        <path d="M100 20V6M84 22 74 12M116 22l10-10" stroke="var(--signal)" />
      </g>
    );
  return (
    <g {...line}>
      <path d="M72 60a28 28 0 0 1 56 0v6H72z" fill="var(--chart)" />
      <rect x="78" y="66" width="44" height="48" rx="8" fill="var(--chart)" />
      <path d="M100 20V8M68 34l-10-9M132 34l10-9M60 60H46M140 60h14" />
      <path d="M90 88h20" />
    </g>
  );
}

export function ItemArt({ kind, title }: { kind: ItemClass; title?: string }) {
  return (
    <svg viewBox="0 0 200 128" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} className="item-art">
      <Body kind={kind} />
    </svg>
  );
}

/** A drawn service label as an image source, used by the judge's walk and by tests. */
export function labelSvg(heading: string, caption: string, date: string, sticker = ""): string {
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const note = sticker
    ? `<g transform="rotate(-4 620 470)"><rect x="430" y="440" width="400" height="76" fill="#fff7b0" stroke="#0E1B2B"/><text x="630" y="488" font-size="27" text-anchor="middle">${esc(sticker)}</text></g>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560" font-family="Georgia, serif" fill="#0E1B2B"><rect width="900" height="560" fill="#e9e6db"/><rect x="40" y="40" width="820" height="480" rx="18" fill="#fbfaf6" stroke="#0E1B2B" stroke-width="5"/><text x="80" y="118" font-size="42" font-weight="bold">${esc(heading)}</text><line x1="80" y1="146" x2="820" y2="146" stroke="#0E1B2B" stroke-width="3"/><text x="80" y="228" font-size="32">${esc(caption)}</text><text x="80" y="336" font-size="92" font-weight="bold" font-family="Courier New, monospace">${esc(date)}</text><text x="80" y="410" font-size="25">Serial 4471-A. Drawn label for demonstration.</text>${note}</svg>`;
}

/** Rasterises a drawn label so that the same photo pipeline reads it. */
export async function labelPhoto(svg: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 560;
    canvas.getContext("2d")!.drawImage(image, 0, 0);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}
