import { useSize } from "../lib/useScan";
import type { Verdict } from "../stats/significance";
import { lang, T } from "../lib/i18n";

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** The mark: a detector seen end-on, with one track that is real (vermilion) among the others. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 34 34" width={size} height={size} aria-hidden="true" fill="none" strokeLinecap="round">
      <circle cx="17" cy="17" r="15.2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17" cy="17" r="9.6" stroke="currentColor" strokeWidth="1" opacity="0.45" />
      <path d="M17 17 C 13 19.5, 9.5 22, 6.4 27.2" stroke="currentColor" strokeWidth="1.3" opacity="0.7" />
      <path d="M17 17 C 14.5 13, 11.8 10.2, 7.6 7.4" stroke="currentColor" strokeWidth="1.3" opacity="0.7" />
      <path d="M17 17 C 21 15.2, 25 12.2, 29 6.8" stroke="#ff6b4f" strokeWidth="2.4" />
      <circle cx="29" cy="6.8" r="2.3" fill="#ff6b4f" />
      <circle cx="17" cy="17" r="1.9" fill="currentColor" />
    </svg>
  );
}

export interface Region {
  start: number;
  end: number;
}

/** Observed series, expected baseline, the tested window and (optionally) a hidden blind region. */
export function SeriesChart(props: {
  y: number[];
  b?: number[];
  labels?: string[];
  win?: Region | null;
  winLevel?: Verdict;
  blind?: Region | null;
  localZ?: number[];
  bars?: boolean;
  unit?: string;
  height?: number;
  errorBars?: boolean;
}) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const { y, b, labels, win, blind, localZ } = props;
  const n = y.length;
  const narrow = w < 520;
  const padL = narrow ? 38 : 56, padR = 12, padT = 12, strip = localZ ? 16 : 0, padB = (narrow ? 26 : 32) + strip;
  const iw = Math.max(10, w - padL - padR), ih = Math.max(10, h - padT - padB);
  const visible = y.filter((_, i) => !(blind && i >= blind.start && i <= blind.end));
  const ymax = Math.max(1e-9, ...visible, ...(b ?? []).filter(Number.isFinite)) * 1.12;
  const ymin = Math.min(0, ...visible);
  const X = (i: number) => padL + ((i + 0.5) / n) * iw;
  const Y = (v: number) => padT + ih - ((v - ymin) / (ymax - ymin)) * ih;
  const bw = Math.max(1, (iw / n) * 0.72);
  const ticks = niceTicks(ymin, ymax, narrow ? 3 : 5);
  const xTickEvery = Math.max(1, Math.ceil(n / (narrow ? 4 : 7)));
  const levelColor = props.winLevel === "discovery" ? "var(--cobalt)" : props.winLevel === "evidence" ? "var(--amber)" : "var(--slate)";
  const isBlind = (i: number) => !!blind && i >= blind.start && i <= blind.end;
  const linePath = (vals: number[], skip?: (i: number) => boolean) => {
    let d = "";
    let pen = false;
    vals.forEach((v, i) => {
      if (skip?.(i) || !Number.isFinite(v)) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  return (
    <div className="fig" ref={ref} style={{ minHeight: props.height ?? 320 }}>
      <svg role="img" aria-label={T("Series with expected baseline", "Série et niveau normal attendu")}>
        <defs>
          <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="7" height="7" fill="var(--amber-soft)" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="var(--amber)" strokeWidth="1.4" opacity="0.55" />
          </pattern>
        </defs>
        <g className="axis">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={padL + iw} y1={Y(t)} y2={Y(t)} stroke="var(--line)" strokeWidth="1" />
              <text x={padL - 8} y={Y(t) + 4} textAnchor="end">{fmtTick(t)}</text>
            </g>
          ))}
          {labels &&
            labels.map((l, i) =>
              i % xTickEvery === 0 ? (
                <text key={i} x={X(i)} y={padT + ih + 18} textAnchor="middle">{shortLabel(l, narrow)}</text>
              ) : null,
            )}
        </g>
        {win && (
          <g>
            <rect x={X(win.start) - iw / n / 2} width={((win.end - win.start + 1) / n) * iw} y={padT} height={ih} fill={levelColor} opacity="0.14" />
            <path d={`M${X((win.start + win.end) / 2)},${padT + 2} l-5,-7 h10 z`} fill={levelColor} transform="translate(0,6)" />
          </g>
        )}
        {props.bars !== false && n <= 240
          ? y.map((v, i) =>
              isBlind(i) ? null : (
                <rect key={i} x={X(i) - bw / 2} width={bw} y={Math.min(Y(v), Y(0))} height={Math.abs(Y(0) - Y(v))}
                  fill={win && i >= win.start && i <= win.end ? levelColor : "var(--ink)"} opacity={win && i >= win.start && i <= win.end ? 0.9 : 0.72} rx={bw > 4 ? 1.5 : 0} />
              ),
            )
          : <path d={linePath(y, isBlind)} fill="none" stroke="var(--ink)" strokeWidth="1.6" />}
        {props.errorBars && y.map((v, i) => isBlind(i) ? null : (
          <line key={"e" + i} x1={X(i)} x2={X(i)} y1={Y(v + Math.sqrt(Math.max(v, 0)))} y2={Y(Math.max(0, v - Math.sqrt(Math.max(v, 0))))} stroke="var(--ink)" strokeWidth="1" opacity="0.5" />
        ))}
        {b && <path d={linePath(b)} fill="none" stroke="var(--cobalt)" strokeWidth="2" strokeDasharray="5 4" />}
        {blind && (
          <g>
            <rect x={X(blind.start) - iw / n / 2} width={((blind.end - blind.start + 1) / n) * iw} y={padT} height={ih} fill="url(#hatch)" />
            <text x={X((blind.start + blind.end) / 2)} y={padT + 18} textAnchor="middle" className="lab" style={{ fill: "var(--amber)", fontWeight: 600 }}>{T("hidden", "masqué")}</text>
          </g>
        )}
        {localZ && localZ.map((z, i) => (
          <rect key={"z" + i} x={X(i) - iw / n / 2} width={iw / n + 0.5} y={h - strip} height={strip - 4}
            fill={z >= 5 ? "var(--cobalt)" : z >= 3 ? "var(--amber)" : z >= 2 ? "var(--slate)" : "var(--grid)"} opacity={isBlind(i) ? 0 : clamp(0.25 + Math.abs(z) / 5, 0.25, 1)} />
        ))}
      </svg>
    </div>
  );
}

/** The instrument: a ruler from 0 to 6σ. Filled marker = global (after look-elsewhere), hollow = local. */
export function SigmaDial({ zGlobal, zLocal, compact }: { zGlobal: number; zLocal?: number; compact?: boolean }) {
  const [ref, { w }] = useSize<HTMLDivElement>();
  const H = compact ? 74 : 92;
  const pad = 14;
  const max = 6.5;
  const X = (z: number) => pad + (clamp(z, 0, max) / max) * (w - 2 * pad);
  const zones: [number, number, string, string][] = [
    [0, 2, "var(--grid)", T("noise", "bruit")],
    [2, 3, "color-mix(in srgb, var(--slate) 30%, transparent)", T("hint", "piste")],
    [3, 5, "var(--amber-soft)", T("evidence", "indication")],
    [5, max, "var(--cobalt-soft)", T("discovery", "découverte")],
  ];
  const y0 = 28, bh = 16;
  const color = zGlobal >= 5 ? "var(--cobalt)" : zGlobal >= 3 ? "var(--amber)" : "var(--ink)";
  return (
    <div ref={ref} style={{ position: "relative", height: H }}>
      <svg width="100%" height={H} role="img" aria-label={`Global significance ${zGlobal.toFixed(1)} sigma`}>
        {zones.map(([a, b, f, name]) => (
          <g key={name}>
            <rect x={X(a)} width={X(b) - X(a)} y={y0} height={bh} fill={f} />
            {w > 380 && <text x={(X(a) + X(b)) / 2} y={y0 + bh + 30} textAnchor="middle" className="lab">{name}</text>}
          </g>
        ))}
        {[0, 1, 2, 3, 4, 5, 6].map((t) => (
          <g key={t}>
            <line x1={X(t)} x2={X(t)} y1={y0 + bh} y2={y0 + bh + 6} stroke="var(--muted)" />
            <text x={X(t)} y={y0 + bh + 17} textAnchor="middle" className="lab">{t}σ</text>
          </g>
        ))}
        {zLocal !== undefined && zLocal > zGlobal + 0.05 && (
          <g>
            <line x1={X(zLocal)} x2={X(zGlobal) + 6} y1={y0 - 10} y2={y0 - 10} stroke="var(--muted)" strokeWidth="1.2" strokeDasharray="3 3" />
            <circle cx={X(zLocal)} cy={y0 - 10} r="5" fill="var(--panel)" stroke="var(--muted)" strokeWidth="1.5" />
          </g>
        )}
        <path d={`M${X(zGlobal)},${y0 + bh + 1} l-7,-12 h14 z`} transform={`translate(0,-${bh + 6})`} fill={color} />
        <line x1={X(zGlobal)} x2={X(zGlobal)} y1={y0 - 4} y2={y0 + bh} stroke={color} strokeWidth="3" />
      </svg>
    </div>
  );
}

/** Distribution of the largest bump found in pseudo-experiments without any real effect. */
export function ToyHist({ toys, observed }: { toys: number[]; observed: number }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const narrow = w < 520;
  const padL = 10, padR = 10, padT = 10, padB = 28;
  const hi = Math.max(5, observed + 0.5, ...toys);
  const nb = 40;
  const counts = new Array(nb).fill(0);
  toys.forEach((t) => counts[Math.min(nb - 1, Math.floor((t / hi) * nb))]++);
  const cmax = Math.max(1, ...counts);
  const iw = w - padL - padR, ih = h - padT - padB;
  const X = (z: number) => padL + (z / hi) * iw;
  return (
    <>
    <div className="fig short" ref={ref}>
      <svg role="img" aria-label={T("Biggest bump in random histories", "Plus grosse bosse dans des histoires aléatoires")}>
        {counts.map((c, i) => (
          <rect key={i} x={padL + (i / nb) * iw + 0.5} width={iw / nb - 1} y={padT + ih - (c / cmax) * ih} height={(c / cmax) * ih}
            fill={(i + 0.5) / nb * hi >= observed ? "var(--amber)" : "var(--slate)"} opacity="0.75" />
        ))}
        {[3, 5].filter((t) => t <= hi).map((t) => (
          <line key={"ref" + t} x1={X(t)} x2={X(t)} y1={padT} y2={padT + ih} stroke="var(--muted)" strokeDasharray="2 4" opacity="0.7" />
        ))}
        <line x1={X(observed)} x2={X(observed)} y1={padT - 4} y2={padT + ih} stroke="var(--ink)" strokeWidth="2" />
        <text x={Math.min(X(observed) + 6, w - 90)} y={padT + 10} className="lab" style={{ fill: "var(--ink)", fontWeight: 600 }}>{T("yours", "le vôtre")}</text>
        {Array.from({ length: Math.floor(hi) + 1 }, (_, t) => t).filter((t) => !narrow || t % 2 === 0).map((t) => (
          <text key={t} x={X(t)} y={h - 8} textAnchor="middle" className="lab">{t}σ</text>
        ))}
      </svg>
    </div>
      <div className="legend" style={{ marginTop: 6 }}>
        <span><i style={{ background: "var(--slate)" }} />{T("chance did less than you", "le hasard a fait moins que vous")}</span>
        <span><i style={{ background: "var(--amber)" }} />{T("chance did as well or better", "le hasard a fait aussi bien ou mieux")}</span>
      </div>
    </>
  );
}

function niceTicks(a: number, b: number, n: number): number[] {
  const span = b - a || 1;
  const step0 = span / n;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const out: number[] = [];
  for (let t = Math.ceil(a / step) * step; t <= b; t += step) out.push(+t.toFixed(10));
  return out;
}

function fmtTick(t: number): string {
  if (Math.abs(t) >= 1e6) return (t / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (Math.abs(t) >= 1e3) return (t / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
  return String(+t.toFixed(2));
}

function shortLabel(l: string, narrow: boolean): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(l);
  if (m) {
    const months = lang === "fr" ? ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${+m[3]} ${months[+m[2] - 1]}`;
  }
  return narrow && l.length > 8 ? l.slice(0, 8) : l.length > 14 ? l.slice(0, 14) : l;
}
