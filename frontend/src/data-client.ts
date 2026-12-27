import { appUrl, backendUrl } from './runtime-url';
import type { Snapshot } from './snapshot';

// Only the GitHub Pages build ships snapshot.json; the Node service always answers live.
const hasSnapshot = import.meta.env.VITE_SNAPSHOT === 'true';
let snapshotRequest: Promise<Snapshot | null> | null = null;
let backendFailed = false;

export const unavailableMessage = '展覽資料服務暫時無法連線。請稍後再試，或直接查看館方網站。';
export function retryBackend() { backendFailed = false; }

function loadSnapshot(): Promise<Snapshot | null> {
  snapshotRequest ??= fetch(appUrl('snapshot.json'))
    .then((response) => (response.ok ? response.json() as Promise<Snapshot> : null))
    .catch(() => null);
  return snapshotRequest;
}

/** Live API first. On an outage or a slow cold start, fall back to the dated copy when there is one. */
export async function loadData<T>(path: string, signal: AbortSignal, fromSnapshot: (snapshot: Snapshot) => T):
  Promise<{ data: T; snapshotAt: string | null }> {
  if (!(hasSnapshot && backendFailed)) {
    const timeout = AbortSignal.timeout(hasSnapshot ? 8_000 : 90_000);
    try {
      const response = await fetch(backendUrl(path), { signal: AbortSignal.any([signal, timeout]) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { data: await response.json() as T, snapshotAt: null };
    } catch (error) {
      if (signal.aborted) throw error;
      backendFailed = true;
    }
  }
  const snapshot = hasSnapshot ? await loadSnapshot() : null;
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
  if (!snapshot) throw new Error(unavailableMessage);
  return { data: fromSnapshot(snapshot), snapshotAt: snapshot.generatedAt };
}
