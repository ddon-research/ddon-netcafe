import React, { useEffect, useRef } from 'react';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import ContentVisibility from '@theme/ContentVisibility';
import DocItemContent from '@theme/DocItem/Content';
import { useLocale } from '@site/src/components/locale';
import PageTopButton from '@site/src/components/PageTopButton';
import dates from '@site/src/data/dates.generated.json';

function PageDates({ id }) {
  const { words } = useLocale();
  const d = dates[id];
  if (!d || !d.captured) return null;
  const orig = d.origPath || '';
  const archiveHistoryUrl = 'https://web.archive.org/web/*/http://netcafe.dd-on.jp/' + orig;
  return (
    <p className="pm-dates">
      {words.capturedLabel}
      {d.url ? (
        <a href={d.url} target="_blank" rel="noopener noreferrer">
          {d.captured}
        </a>
      ) : (
        d.captured
      )}
      {' ('}
      <a href={archiveHistoryUrl} target="_blank" rel="noopener noreferrer">
        {words.allCaptures}
      </a>
      {')'}
    </p>
  );
}

export default function DocItemLayout({ children }) {
  const { metadata } = useDoc();
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const btn = root.querySelector('[data-scroll-top="true"]');
    if (!btn) return undefined;
    const onClick = (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const onKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    btn.addEventListener('click', onClick);
    btn.addEventListener('keydown', onKey);
    return () => {
      btn.removeEventListener('click', onClick);
      btn.removeEventListener('keydown', onKey);
    };
  }, [metadata.id]);

  return (
    <div className="netcafe-doc-shell" ref={rootRef}>
      <ContentVisibility metadata={metadata} />
      <article>
        <DocItemContent>{children}</DocItemContent>
      </article>
      <div className="pm-meta">
        <PageDates id={metadata.id} />
      </div>
      <PageTopButton />
    </div>
  );
}
