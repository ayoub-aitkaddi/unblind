// Tolerant parser for pasted or uploaded tables: CSV, semicolon (European Excel), tabs, or a bare list of numbers.

export interface Table {
  headers: string[];
  rows: string[][];
}

export function parseNumber(s: string): number {
  if (s == null) return NaN;
  let t = s.trim().replace(/[\s  ']/g, "").replace(/[%€$£]/g, "");
  if (t === "") return NaN;
  // "1.234,5" or "1234,5" (European) -> 1234.5
  if (/,\d+$/.test(t) && !/\.\d+$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  else t = t.replace(/,/g, "");
  const v = Number(t);
  return Number.isFinite(v) ? v : NaN;
}

export function parseTable(text: string): Table {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const first = lines.slice(0, 5).join("\n");
  const delim = first.includes("\t") ? "\t" : first.includes(";") ? ";" : first.includes(",") && lines.length > 1 && lines[0].split(",").length > 1 && !/^\s*-?\d+(,\d+)?\s*$/.test(lines[0]) ? "," : null;
  let cells: string[][];
  if (delim) cells = lines.map((l) => splitLine(l, delim));
  else {
    // bare numbers separated by spaces / newlines
    const toks = lines.join(" ").split(/[\s]+/).filter(Boolean);
    return { headers: ["value"], rows: toks.map((t) => [t]) };
  }
  const width = Math.max(...cells.map((c) => c.length));
  const headerLooksText = cells[0].some((c) => Number.isNaN(parseNumber(c))) && cells.length > 1 && cells[1].some((c) => !Number.isNaN(parseNumber(c)));
  const headers = headerLooksText ? cells[0].map((h, i) => h || `column ${i + 1}`) : Array.from({ length: width }, (_, i) => `column ${i + 1}`);
  const rows = headerLooksText ? cells.slice(1) : cells;
  return { headers, rows };
}

function splitLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (ch === delim && !q) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** Columns where most cells are numbers. */
export function numericColumns(t: Table): number[] {
  return t.headers
    .map((_, i) => i)
    .filter((i) => {
      const vals = t.rows.map((r) => parseNumber(r[i] ?? ""));
      return vals.filter((v) => !Number.isNaN(v)).length >= Math.max(1, 0.8 * t.rows.length);
    });
}

/** Does this column look like daily dates? Then a weekly rhythm is likely. */
export function looksDaily(t: Table, col: number): boolean {
  const ds = t.rows.slice(0, 30).map((r) => Date.parse(r[col] ?? ""));
  if (ds.some((d) => Number.isNaN(d)) || ds.length < 8) return false;
  const gaps = ds.slice(1).map((d, i) => (d - ds[i]) / 86400000);
  return gaps.filter((g) => Math.abs(g - 1) < 0.1).length >= 0.8 * gaps.length;
}
