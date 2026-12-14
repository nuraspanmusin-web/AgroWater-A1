/**
 * Lightweight external store with the action timeline (consumed via useSyncExternalStore).
 * Kept outside Redux on purpose: logging actions INTO the store would itself produce actions.
 */
export type ActionPhase = 'sync' | 'pending' | 'fulfilled' | 'rejected';

export interface ActionLogEntry {
  id: number;
  type: string;
  feature: string;
  phase: ActionPhase;
  at: number;
  durationMs?: number;
}

type Listener = () => void;
const LIMIT = 80;
let entries: ActionLogEntry[] = [];
let seq = 0;
const listeners = new Set<Listener>();
const pendingStarts = new Map<string, number>();

export const actionLog = {
  push(type: string, requestId?: string) {
    const phase: ActionPhase = type.endsWith('/pending')
      ? 'pending'
      : type.endsWith('/fulfilled')
        ? 'fulfilled'
        : type.endsWith('/rejected')
          ? 'rejected'
          : 'sync';
    const at = performance.now();
    let durationMs: number | undefined;
    if (requestId && phase === 'pending') pendingStarts.set(requestId, at);
    if (requestId && (phase === 'fulfilled' || phase === 'rejected')) {
      const start = pendingStarts.get(requestId);
      if (start !== undefined) durationMs = at - start;
      pendingStarts.delete(requestId);
    }
    entries = [{ id: ++seq, type, feature: type.split('/')[0] ?? 'app', phase, at: Date.now(), durationMs }, ...entries].slice(0, LIMIT);
    listeners.forEach((l) => l());
  },
  clear() {
    entries = [];
    listeners.forEach((l) => l());
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => entries,
};
