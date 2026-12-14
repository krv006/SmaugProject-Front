import { cardResults } from "@/shared/api";
import type { ActiveFilters } from "./model";

let running = 0;
const queue: Array<() => void> = [];
async function acquire(signal: AbortSignal) {
  signal.throwIfAborted();
  if (running < 4) {
    running++;
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const start = () => {
      signal.removeEventListener("abort", abort);
      resolve();
    };
    const abort = () => {
      const index = queue.indexOf(start);
      if (index !== -1) queue.splice(index, 1);
      reject(signal.reason);
    };
    queue.push(start);
    signal.addEventListener("abort", abort, { once: true });
  });
}

export async function executeCard(
  dashboard: string,
  card: string,
  filters: ActiveFilters,
  signal: AbortSignal,
  useCache: boolean,
) {
  await acquire(signal);
  try {
    signal.throwIfAborted();
    const result = await cardResults(
      dashboard,
      card,
      { filters, use_cache: useCache },
      { signal },
    );
    return { ...result, sql: null };
  } finally {
    const next = queue.shift();
    if (next) next();
    else running--;
  }
}
