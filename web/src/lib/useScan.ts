import { useEffect, useRef, useState } from "react";
import { analyze, type ScanConfig, type ScanResult } from "../stats/bumphunt";

/** Run a scan in a Web Worker (falls back to the main thread if workers are unavailable). Debounced. */
export function useScan(cfg: ScanConfig | null) {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [progress, setProgress] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const key = cfg ? JSON.stringify(cfg) : "";

  useEffect(() => {
    if (!cfg) {
      setResult(null);
      return;
    }
    const id = ++seq.current;
    setProgress(0);
    const timer = setTimeout(() => {
      try {
        if (!worker.current) worker.current = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
        const w = worker.current;
        w.onmessage = (e) => {
          if (e.data.id !== seq.current) return;
          if (e.data.progress !== undefined) setProgress(e.data.progress);
          if (e.data.result) {
            setResult(e.data.result);
            setProgress(1);
            setError(null);
          }
          if (e.data.error) setError(e.data.error);
        };
        w.onerror = () => {
          // Fallback: compute synchronously
          worker.current = null;
          setResult(analyze(cfg));
          setProgress(1);
        };
        w.postMessage({ id, cfg });
      } catch {
        setResult(analyze(cfg));
        setProgress(1);
      }
    }, 180);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => () => worker.current?.terminate(), []);
  return { result, progress, error };
}

/** Track an element's size for drawing SVG charts at real pixel size. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ w: 600, h: 320 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 600, h: el.clientHeight || 320 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}
