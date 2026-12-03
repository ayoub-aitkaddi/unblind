// Runs the bump hunt (with its pseudo-experiments) off the main thread.
import { analyze, type ScanConfig } from "../stats/bumphunt";

self.onmessage = (e: MessageEvent<{ id: number; cfg: ScanConfig }>) => {
  const { id, cfg } = e.data;
  try {
    const result = analyze(cfg, (f) => self.postMessage({ id, progress: f }));
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({ id, error: String(err) });
  }
};
