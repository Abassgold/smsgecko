import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Turns bare "smsgecko.com/sms-api" mentions in post text into real links to that page on this site. A plain
 * "smsgecko.com" (or "www.smsgecko.com") links to the home page. Trailing full stops and commas stay outside the link.
 */
const MENTION = /(?:www\.)?smsgecko\.com((?:\/[a-z0-9][a-z0-9-]*)*)/gi;

export function linkify(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(MENTION)) {
    const start = m.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    out.push(
      <Link key={start} href={m[1] || '/'} className="font-medium text-accent hover:underline">
        {m[0]}
      </Link>,
    );
    last = start + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
