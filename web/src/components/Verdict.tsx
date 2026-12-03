import { useEffect, useMemo, useState, type ReactNode } from "react";
import { formatP, zToP } from "../stats/math";
import { fmtZ, oneIn, plainVerdict, verdictName } from "../lib/words";
import { T, locale } from "../lib/i18n";
import { SigmaDial } from "./Charts";

export function VerdictPanel(props: {
  zGlobal: number;
  pGlobal: number;
  zLocal: number;
  what: string;
  expert: boolean;
  details?: [string, string][];
  children?: ReactNode;
  busy?: number;
  /** How many places were searched, in words ("180 stretches of days tested"). Drives the "why" explanation. */
  searched?: string;
}) {
  const v = plainVerdict(props.zGlobal, props.pGlobal, props.zLocal, props.what);
  return (
    <section className={`panel verdict ${v.level}`} aria-live="polite">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className={`pill ${v.level}`}>{verdictName(v.level)}</span>
        <span className="num muted small">{props.zGlobal.toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}σ</span>
      </div>
      <p className="headline">{v.headline}</p>
      <p>{v.sentence}</p>
      <SigmaDial zGlobal={props.zGlobal} zLocal={props.zLocal} />
      <p className="small muted" style={{ marginTop: 4 }}>
        {T("▼ where your result really stands", "▼ où se situe vraiment votre résultat")}{props.zLocal > props.zGlobal + 0.05 ? T(" · ○ how it looked before accounting for everywhere you looked", " · ○ ce qu’il semblait avant de compter tous les endroits regardés") : ""}
      </p>
      <p style={{ fontWeight: 600 }}>{v.advice}</p>
      {props.searched && <WhySteps zLocal={props.zLocal} zGlobal={props.zGlobal} pGlobal={props.pGlobal} searched={props.searched} />}
      <details className="sigma-help">
        <summary>{T("What does σ (sigma) mean?", "Que veut dire σ (sigma) ?")}</summary>
        <p className="small">{T("It is the physicists’ scale of surprise: how rare a result would be if only chance were at work. The higher, the rarer.", "C’est l’échelle de surprise des physiciens : à quel point un résultat serait rare si seul le hasard jouait. Plus c’est haut, plus c’est rare.")}</p>
        <table className="sigma-table"><tbody>
          <tr><td>2σ</td><td>{T("1 in 44", "1 fois sur 44")}</td><td className="muted">{T("happens all the time", "arrive tout le temps")}</td></tr>
          <tr><td>3σ</td><td>{T("1 in 740", "1 fois sur 740")}</td><td className="muted">{T("“evidence” in physics", "« indication » en physique")}</td></tr>
          <tr><td>5σ</td><td>{T("1 in 3.5 million", "1 fois sur 3,5 millions")}</td><td className="muted">{T("“discovery”: the Higgs bar", "« découverte » : la barre du Higgs")}</td></tr>
        </tbody></table>
      </details>
      {props.busy !== undefined && props.busy < 1 && (
        <div className="progress" aria-label={T("Running random histories", "Calcul des histoires aléatoires")}><i style={{ width: `${Math.round(props.busy * 100)}%` }} /></div>
      )}
      {props.expert && props.details && (
        <dl className="kv" style={{ marginTop: 12 }}>
          <dt>{T("Local significance (on its own)", "Significativité locale (prise isolément)")}</dt><dd>{props.zLocal.toFixed(2)}σ</dd>
          <dt>{T("Global significance (honest)", "Significativité globale (honnête)")}</dt><dd>{props.zGlobal.toFixed(2)}σ</dd>
          <dt>{T("Global p-value", "p-value globale")}</dt><dd>{formatP(props.pGlobal)}</dd>
          {props.details.map(([k, val]) => (
            <FragmentKV key={k} k={k} v={val} />
          ))}
        </dl>
      )}
      {props.children}
    </section>
  );
}

/** The look-elsewhere effect told in three steps, with this result's own numbers. */
function WhySteps({ zLocal, zGlobal, pGlobal, searched }: { zLocal: number; zGlobal: number; pGlobal: number; searched: string }) {
  const corrected = zLocal > zGlobal + 0.05;
  return (
    <div className="why">
      <p className="eyebrow" style={{ margin: "0 0 10px" }}>{T("Why this verdict", "Pourquoi ce verdict")}</p>
      <ol>
        <li>
          <b>{T("On its own", "Pris isolément")}</b>
          <span>{T(`The most striking result looks like ${fmtZ(zLocal)}: chance alone would do this ${oneIn(zToP(zLocal))}.`, `Le résultat le plus frappant vaut ${fmtZ(zLocal)} : le hasard seul ferait cela ${oneIn(zToP(zLocal))}.`)}</span>
        </li>
        <li>
          <b>{T("But you looked in many places", "Mais vous avez regardé à beaucoup d’endroits")}</b>
          <span>{T(`${searched}. Unblind replayed your data hundreds of times with pure chance and searched each replay the same way.`, `${searched}. Unblind a rejoué vos données des centaines de fois au pur hasard, en cherchant de la même façon dans chaque partie.`)}</span>
        </li>
        <li>
          <b>{T("Honest answer", "Réponse honnête")}</b>
          <span>{corrected
            ? T(`Chance finds something this striking somewhere ${oneIn(pGlobal)}. That is ${fmtZ(zGlobal)}, not ${fmtZ(zLocal)}.`, `Le hasard trouve quelque part quelque chose d’aussi frappant ${oneIn(pGlobal)}. Cela fait ${fmtZ(zGlobal)}, pas ${fmtZ(zLocal)}.`)
            : T(`Searching barely changes the odds here: ${fmtZ(zGlobal)}, chance ${oneIn(pGlobal)}.`, `Ici, chercher partout ne change presque rien : ${fmtZ(zGlobal)}, hasard ${oneIn(pGlobal)}.`)}</span>
        </li>
      </ol>
      <p className="small muted" style={{ margin: "8px 0 0" }}>{T("This correction is the look-elsewhere effect. CERN physicists apply it to every new particle search.", "Cette correction, c’est l’effet « regarder ailleurs ». Les physiciens du CERN l’appliquent à chaque recherche de nouvelle particule.")}</p>
    </div>
  );
}

function FragmentKV({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </>
  );
}

/** A text note recording the question, the method and the result: paste it in a report, a chat or a ticket. */
export function NoteBox({ lines }: { lines: string[] }) {
  const text = lines.join("\n");
  const [copied, setCopied] = useState(false);
  return (
    <details className="panel">
      <summary>{T("Note for your report", "Note pour votre compte rendu")}</summary>
      <pre style={{ whiteSpace: "pre-wrap", fontFamily: "var(--mono)", fontSize: 13, margin: "8px 0 12px" }}>{text}</pre>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          } catch {
            setCopied(false);
          }
        }}
      >
        {copied ? T("Copied", "Copiée") : T("Copy note", "Copier la note")}
      </button>{" "}
      <a className="btn" href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`} download="unblind-note.txt">{T("Download (.txt)", "Télécharger (.txt)")}</a>
    </details>
  );
}

/** A shareable image of the verdict (4:5, for stories and posts). Rendered as an <img> so it can be long-pressed or right-clicked. */
export function ShareCard({ question, zGlobal, pGlobal }: { question: string; zGlobal: number; pGlobal: number }) {
  const v = plainVerdict(zGlobal, pGlobal, zGlobal);
  const [url, setUrl] = useState("");
  const key = `${question}|${zGlobal.toFixed(2)}`;
  const draw = useMemo(() => () => {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1350;
    const g = c.getContext("2d");
    if (!g) return "";
    const bg = "#0e1530", ink = "#f1f0ea", muted = "#a3a9b8";
    const accent = v.level === "discovery" ? "#ff6b4f" : v.level === "evidence" ? "#f2c14e" : "#a3a9b8";
    g.fillStyle = bg;
    g.fillRect(0, 0, 1080, 1350);
    g.strokeStyle = "rgba(160,172,205,0.1)";
    for (const r of [180, 300, 420, 560]) { g.beginPath(); g.arc(1080, 0, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = "#ff6b4f"; g.fillRect(90, 90, 80, 6);
    g.fillStyle = ink;
    g.font = "600 30px 'Hanken Grotesk Variable', sans-serif";
    g.fillText(T("Real or luck?", "Vrai ou coup de chance ?"), 90, 150);
    g.fillStyle = muted;
    g.font = "400 46px 'Newsreader Variable', serif";
    wrap(g, question || T("My numbers", "Mes chiffres"), 90, 230, 900, 58, 3);
    g.fillStyle = accent;
    g.font = "300 300px 'Newsreader Variable', serif";
    g.fillText(`${Math.max(0, zGlobal).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}σ`, 80, 690);
    g.fillStyle = ink;
    g.font = "400 76px 'Newsreader Variable', serif";
    wrap(g, v.headline, 90, 820, 900, 82, 2);
    g.fillStyle = muted;
    g.font = "400 38px 'Hanken Grotesk Variable', sans-serif";
    wrap(g, T(`Chance alone: ${oneIn(pGlobal)}.`, `Par le seul hasard : ${oneIn(pGlobal)}.`), 90, 1000, 900, 54, 2);
    // ruler
    const X = (z: number) => 90 + (Math.min(z, 6.5) / 6.5) * 900;
    const zones: [number, number, string][] = [[0, 2, "#1f2848"], [2, 3, "#2b3558"], [3, 5, "#4a4430"], [5, 6.5, "#5a2e2c"]];
    zones.forEach(([a, b, col]) => { g.fillStyle = col; g.fillRect(X(a), 1110, X(b) - X(a), 26); });
    g.fillStyle = accent;
    g.fillRect(X(zGlobal) - 4, 1090, 8, 66);
    g.fillStyle = muted;
    g.font = "400 28px 'Hanken Grotesk Variable', sans-serif";
    [0, 3, 5].forEach((t) => g.fillText(`${t}σ`, X(t) - 14, 1190));
    g.fillStyle = ink;
    g.font = "500 34px 'Newsreader Variable', serif";
    g.fillText(T("Checked with Unblind", "Vérifié avec Unblind"), 90, 1280);
    g.fillStyle = muted;
    g.font = "400 26px 'Hanken Grotesk Variable', sans-serif";
    g.fillText(T("particle-physics statistics for everyday numbers", "les statistiques du LHC pour vos chiffres"), 480, 1280);
    return c.toDataURL("image/png");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    let alive = true;
    (document.fonts?.ready ?? Promise.resolve()).then(() => alive && setUrl(draw()));
    return () => { alive = false; };
  }, [draw]);
  return (
    <details className="panel share">
      <summary>{T("Share card", "Carte à partager")}</summary>
      <p className="small muted">{T("Long-press or right-click the image to save it, then post it.", "Appui long ou clic droit sur l’image pour l’enregistrer, puis publiez-la.")}</p>
      {url && <img src={url} alt={`${T("Verdict card", "Carte du verdict")} : ${v.headline}`} style={{ width: "100%", maxWidth: 360, border: "1px solid var(--line)" }} />}
      <div className="row" style={{ marginTop: 10 }}>
        <a className="btn" href={url} download="unblind-verdict.png">{T("Download image", "Télécharger l’image")}</a>
      </div>
    </details>
  );
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines: number) {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + " " + words[i] : words[i];
    if (g.measureText(test).width > maxW && line) {
      g.fillText(lines === maxLines - 1 ? line + "…" : line, x, y + lines * lh);
      lines++;
      line = words[i];
      if (lines >= maxLines) return;
    } else line = test;
  }
  if (line) g.fillText(line, x, y + lines * lh);
}
