import React, { useState } from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import DefaultNavbarItem from '@theme-original/NavbarItem/DefaultNavbarItem';
import navData from '@site/src/data/crossSiteNav.json';

export default function StartingDropdown({ type: _type, ...props }) {
  const [open, setOpen] = useState(false);
  const { i18n } = useDocusaurusContext();
  const locale = i18n?.currentLocale === 'en' ? 'en' : 'ja';
  const labelOf = (item) => (locale === 'en' ? item.en : item.ja);
  const baseHref = (props.href || '').replace(/\/+$/, '');
  const entries = navData.starting || [];

  if (props.mobile) {
    return <DefaultNavbarItem {...props} />;
  }

  return (
    <div
      className={`navbar__item pm-gnavi-shop${open ? ' is-open' : ''}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <DefaultNavbarItem {...props} />
      <ul className="pm-gnavi-shop-menu">
        {entries.map((item) => {
          const text = labelOf(item);
          if (item.netcafeTo) {
            return (
              <li key={`local-${item.netcafeTo}`} className="pm-gnavi-shop-item">
                <Link to={item.netcafeTo} onClick={() => setOpen(false)}>
                  {text}
                </Link>
              </li>
            );
          }
          const href = item.to === '/' ? (baseHref ? baseHref + '/' : '/') : baseHref + item.to;
          return (
            <li key={item.to} className="pm-gnavi-shop-item">
              <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
                {text}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
