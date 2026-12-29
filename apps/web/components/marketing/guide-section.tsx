import Link from 'next/link';
import type { Guide } from '@/lib/guides';

/** The hand-written note on a catalog page. */
export function GuideSection({ title, guide }: { title: string; guide: Guide }) {
  return (
    <section className="mt-10 max-w-2xl text-[15px] leading-relaxed text-muted">
      <h2 className="text-xl font-bold text-text">{title}</h2>
      <p className="mt-3">{guide.intro}</p>
      <ul className="mt-3 list-disc space-y-1.5 pl-5">
        {guide.tips.map((t) => <li key={t}>{t}</li>)}
      </ul>
      {guide.links && guide.links.length > 0 && (
        <p className="mt-3">
          <b className="text-text">Read next:</b>{' '}
          {guide.links.map(([label, href], i) => (
            <span key={href}>{i > 0 && ' · '}<Link href={href} className="font-medium text-accent hover:underline">{label}</Link></span>
          ))}
        </p>
      )}
    </section>
  );
}
