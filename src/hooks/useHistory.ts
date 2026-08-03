import { useCallback, useEffect, useRef, useState } from "react";

const LIMIT = 60;

/**
 * Snapshot-based undo/redo.
 * Call `commit()` immediately *before* mutating the tracked value.
 */
export function useHistory<T>(present: T, apply: (value: T) => void) {
  const presentRef = useRef(present);
  presentRef.current = present;

  const past = useRef<T[]>([]);
  const future = useRef<T[]>([]);
  const [, bump] = useState(0);
  const sync = useCallback(() => bump((n) => n + 1), []);

  const commit = useCallback(() => {
    past.current = [...past.current, presentRef.current].slice(-LIMIT);
    future.current = [];
    sync();
  }, [sync]);

  const undo = useCallback(() => {
    const prev = past.current[past.current.length - 1];
    if (prev === undefined) return;
    past.current = past.current.slice(0, -1);
    future.current = [presentRef.current, ...future.current];
    apply(prev);
    sync();
  }, [apply, sync]);

  const redo = useCallback(() => {
    const next = future.current[0];
    if (next === undefined) return;
    future.current = future.current.slice(1);
    past.current = [...past.current, presentRef.current].slice(-LIMIT);
    apply(next);
    sync();
  }, [apply, sync]);

  const reset = useCallback(() => {
    past.current = [];
    future.current = [];
    sync();
  }, [sync]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  return {
    commit,
    undo,
    redo,
    reset,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
  };
}
