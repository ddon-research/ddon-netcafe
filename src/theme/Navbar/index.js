import React, { useEffect } from 'react';
import Navbar from '@theme-original/Navbar';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useLocale } from '@site/src/components/locale';

export default function NavbarWrapper(props) {
  const base = useBaseUrl('/');
  const { pathname } = useLocation();
  const { words } = useLocale();
  const rel = pathname.startsWith(base) ? pathname.slice(base.length).replace(/\/$/, '') : '';

  useEffect(() => {
    const onClick = (e) => {
      const a = e.target?.closest?.('.navbar a[lang]');
      if (!a) return;
      const lang = a.getAttribute('lang');
      if (lang === 'ja' || lang === 'en') {
        try {
          localStorage.setItem('ddon-locale', lang);
          localStorage.setItem('ddon-netcafe-locale', lang);
        } catch {}
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  const isNoticeArticle = /^notice\/notice\d+$/.test(rel);
  const sectionLabel = words.sectionLabels[rel] || (isNoticeArticle ? rel.replace('notice/', '') : rel);

  return (
    <div className="pm-header-wrap">
      <Navbar {...props} />
      <div className="pm-crumbs">
        <ol>
          <li>{rel ? <Link to="/">{words.siteName}</Link> : <span>{words.siteName}</span>}</li>
          {isNoticeArticle && (
            <li>
              <Link to="/notice/list">{words.sectionLabels['notice/list']}</Link>
            </li>
          )}
          {rel === 'shop/collaboroom' && (
            <li>
              <Link to="/shop/list">{words.sectionLabels['shop/list']}</Link>
            </li>
          )}
          {rel && (
            <li>
              <span>{sectionLabel}</span>
            </li>
          )}
        </ol>
      </div>
    </div>
  );
}
