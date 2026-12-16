import React, { useMemo, useState } from 'react';
import Link from '@docusaurus/Link';
import { useLocale } from '@site/src/components/locale';
import notices from '@site/src/data/notices.generated.json';

const PAGE_SIZE = 20;

export default function NoticeArchiveIndex() {
  const { locale, words, trLabel } = useLocale();
  const n = words.notices;
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return notices;
    return notices.filter((it) => {
      const shown = locale === 'en' ? trLabel(it.title) : it.title;
      return shown.toLowerCase().includes(q) || it.title.toLowerCase().includes(q) || it.date.toLowerCase().includes(q);
    });
  }, [filter, locale, trLabel]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const slice = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  return (
    <div className="netcafe-extra netcafe-notice-archive">
      <div className="netcafe-notice-archive-head">
        <h4>{n.heading}</h4>
        <p>{n.subtitle(notices.length)}</p>
        <input
          type="search"
          value={filter}
          placeholder={n.filterPlaceholder}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <dl className="netcafe-notice-archive-list">
        {slice.map((it) => (
          <React.Fragment key={it.docId}>
            <dt>{it.date}</dt>
            <dd>
              <Link to={`/${it.docId}`}>{trLabel(it.title)}</Link>
            </dd>
          </React.Fragment>
        ))}
      </dl>
      {totalPages > 1 && (
        <div className="netcafe-pager">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            {n.prevPage}
          </button>
          <span>{n.pageLabel(safePage, totalPages, filtered.length)}</span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            {n.nextPage}
          </button>
        </div>
      )}
    </div>
  );
}
