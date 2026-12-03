import { useRef, useState, type ReactNode } from "react";
import { T } from "../lib/i18n";

/** Files above this size are refused: a browser tab would freeze parsing them. */
export const MAX_FILE_BYTES = 5_000_000;

/** Paste box + file picker + drag-and-drop + example chips. Files are read locally and never uploaded. */
export function DataInput(props: {
  text: string;
  onText: (t: string) => void;
  samples: { id: string; title: string; blurb: string }[];
  sampleId: string | null;
  onSample: (id: string) => void;
  hint: string;
  children?: ReactNode;
  label?: string;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState("");
  const read = (f: File) => {
    if (f.size > MAX_FILE_BYTES) {
      setErr(T(`This file is ${(f.size / 1e6).toFixed(1)} MB; the limit is 5 MB. Keep the date and value columns only, or aggregate by day.`, `Ce fichier fait ${(f.size / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo ; la limite est de 5 Mo. Gardez seulement les colonnes date et valeur, ou regroupez par jour.`));
      return;
    }
    setErr("");
    f.text().then(props.onText).catch(() => setErr(T("This file could not be read as text.", "Ce fichier n’a pas pu être lu comme du texte.")));
  };
  const sample = props.samples.find((s) => s.id === props.sampleId);
  return (
    <section
      className="panel stackv"
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) read(f); }}
      style={over ? { borderColor: "var(--cobalt)", boxShadow: "0 0 0 2px var(--cobalt-soft)" } : undefined}
    >
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h3 style={{ margin: 0 }}>{props.label ?? T("Your data", "Vos données")}</h3>
        <span className="small muted">{T("Stays on your device. Nothing is uploaded.", "Reste sur votre appareil. Rien n’est envoyé.")}</span>
      </div>
      <div className="row" role="group" aria-label="Examples">
        <span className="small muted">{T("Try an example:", "Essayez un exemple :")}</span>
        {props.samples.map((s) => (
          <button key={s.id} className={props.sampleId === s.id ? "primary" : ""} onClick={() => props.onSample(s.id)} style={{ minHeight: 38, fontWeight: 500 }}>{s.title}</button>
        ))}
      </div>
      {sample && <p className="small" style={{ margin: 0 }}><b>{T("Synthetic example.", "Exemple fictif.")}</b> {sample.blurb}</p>}
      <textarea aria-label={T("Paste your data", "Collez vos données")} value={props.text} onChange={(e) => props.onText(e.target.value)} spellCheck={false} />
      <div className="row">
        <button onClick={() => file.current?.click()}>{T("Open a CSV file", "Ouvrir un fichier CSV")}</button>
        <span className="small muted">{T("or drop it here", "ou déposez-le ici")} · {props.hint}</span>
        <input ref={file} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ""; }} />
      </div>
      {err && <p className="small" role="alert" style={{ margin: 0, color: "var(--red)" }}>{err}</p>}
      {props.children}
    </section>
  );
}
