'use client';

import { useEffect, useState } from 'react';
import { API_BASE } from '@/lib/api';

/** "N people registered today": the real count of accounts created since 00:00 UTC. Hidden until it is above zero or if the request fails. */
export function SignupsToday({ className }: { className?: string }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/v1/stats/signups-today`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { count?: number } | null) => {
        if (alive && d && typeof d.count === 'number') setCount(d.count);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!count) return null;
  return (
    <p className={className ?? 'text-sm text-muted'}>
      <span className="font-semibold text-accent">{count.toLocaleString('en-US')}</span> {count === 1 ? 'person' : 'people'} registered today
    </p>
  );
}
