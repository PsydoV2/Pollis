"use client";
import { useEffect, useState } from "react";

const MAX_TIMEOUT = 2 ** 31 - 1;

function formatTimeLeft(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s < 60) return "in <1m";
  if (s < 3600) return `in ${Math.floor(s / 60)}m`;
  if (s < 86400) return `in ${Math.floor(s / 3600)}h`;
  return `in ${Math.floor(s / 86400)}d`;
}

/**
 * Live "ended / ends in …" status. Re-renders every 30s for the label and
 * exactly when the poll ends, so vote buttons disappear on time.
 */
export function usePollTiming(endsAt: bigint) {
  const endMs = Number(endsAt) * 1000;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const remaining = endMs - Date.now();
    if (remaining <= 0) return;
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    const end =
      remaining < MAX_TIMEOUT
        ? setTimeout(() => setNow(Date.now()), remaining + 50)
        : undefined;
    return () => {
      clearInterval(tick);
      clearTimeout(end);
    };
  }, [endMs]);

  const isEnded = now >= endMs;
  return { isEnded, timeLeft: isEnded ? null : formatTimeLeft(endMs - now) };
}
