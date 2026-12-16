import React, { useEffect, useMemo, useState } from 'react';
import Link from '@docusaurus/Link';
import { useHistory, useLocation } from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { Img } from '@site/src/components/Img';
import { useLocale } from '@site/src/components/locale';
import storesData from '@site/src/data/stores.generated.json';

const PAGE_SIZE = 25;
const ARCHIVED_PREFS = new Set(['13', '14']);

function decodeLegacyParam(raw) {
  if (!raw) return '';
  let s = raw.replace(/\+/g, ' ');
  if (/%25u[0-9a-fA-F]{4}/i.test(s)) {
    try {
      s = decodeURIComponent(s);
    } catch {}
  }
  if (/%u[0-9a-fA-F]{4}/i.test(s)) {
    s = s.replace(/%u([0-9a-fA-F]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function parseQuery(search) {
  const raw = (search || '').replace(/^\?/, '');
  const out = { ac: '', sk: '', ty: '' };
  if (!raw) return out;
  for (const part of raw.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const k = eq === -1 ? part : part.slice(0, eq);
    const v = eq === -1 ? '' : part.slice(eq + 1);
    if (k === 'ac' || k === 'ty') out[k] = decodeLegacyParam(v).trim();
    else if (k === 'sk') out.sk = decodeLegacyParam(v).trim();
  }
  return out;
}

export default function NetCafeSearch({ mode = 'top', showCollab = false }) {
  const { locale, words, prefectures, regions } = useLocale();
  const s = words.search;
  const location = useLocation();
  const history = useHistory();
  const shopListBase = useBaseUrl('/shop/list');

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const urlParams = useMemo(
    () => (mounted ? parseQuery(location.search) : { ac: '', sk: '', ty: '' }),
    [mounted, location.search]
  );

  const [area, setArea] = useState('');
  const [keyword, setKeyword] = useState('');
  const [premiumOnly, setPremiumOnly] = useState(false);
  const [openRegion, setOpenRegion] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setArea(urlParams.ac);
    setKeyword(urlParams.sk);
    setPremiumOnly(urlParams.ty.split(',').includes('12'));
    setPage(1);
  }, [urlParams.ac, urlParams.sk, urlParams.ty]);

  useEffect(() => {
    if (!openRegion) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenRegion(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openRegion]);

  const prefMap = useMemo(() => {
    const m = new Map();
    for (const p of prefectures) m.set(String(p.ac), p);
    return m;
  }, [prefectures]);

  const submitSearch = (nextAc = area, nextSk = keyword, nextPrem = premiumOnly) => {
    setOpenRegion(null);
    const q = new URLSearchParams();
    if (nextAc) q.set('ac', nextAc);
    if (nextSk.trim()) q.set('sk', nextSk.trim());
    if (nextPrem) q.set('ty', '12');
    const qs = q.toString();
    history.push(`${shopListBase}${qs ? `?${qs}` : ''}#shoplist`);
    if (mode === 'list') {
      const el = typeof document !== 'undefined' ? document.getElementById('shoplist') : null;
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const hasQuery = Boolean(urlParams.ac || urlParams.sk || urlParams.ty.split(',').includes('12'));
  const isUnarchivedPref = Boolean(urlParams.ac && urlParams.ac !== 'all' && !ARCHIVED_PREFS.has(urlParams.ac));

  const filteredStores = useMemo(() => {
    if (!hasQuery || isUnarchivedPref) return [];
    const acNum = urlParams.ac && urlParams.ac !== 'all' ? Number(urlParams.ac) : null;
    const kw = urlParams.sk.trim().toLowerCase();
    const prem = urlParams.ty.split(',').includes('12');
    return storesData.filter((st) => {
      if (acNum !== null && st.ac !== acNum) return false;
      if (prem && !st.isPremium) return false;
      if (kw) {
        const hay = `${st.name} ${st.address} ${st.tel} ${st.prefJa} ${st.prefEn}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [hasQuery, isUnarchivedPref, urlParams.ac, urlParams.sk, urlParams.ty]);

  const totalPages = Math.max(1, Math.ceil(filteredStores.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => filteredStores.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredStores, safePage]
  );

  const activePref = urlParams.ac && urlParams.ac !== 'all' ? prefMap.get(urlParams.ac) : null;
  const activePrefName = activePref ? (locale === 'en' ? activePref.en : activePref.ja) : '';

  const searchMapJsx = (
    <div className="searchFull" id="searchMap">
        <div className="searchFll" id="searchCitykey">
          <select
            id="selArea"
            name="selArea"
            value={area === 'all' ? '' : area}
            onChange={(e) => {
              const v = e.target.value;
              setArea(v);
              submitSearch(v, keyword, premiumOnly);
            }}
          >
            <option value="">{s.prefPlaceholder}</option>
            {prefectures.map((p) => (
              <option key={p.ac} value={String(p.ac)}>
                {locale === 'en' ? `${p.en} (${p.ja})` : p.ja}
              </option>
            ))}
          </select>

          <input
            type="text"
            id="txtKeyword"
            name="txtKeyword"
            maxLength={32}
            value={keyword}
            placeholder={locale === 'en' ? s.keywordPlaceholder : undefined}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submitSearch(area, keyword, premiumOnly);
              }
            }}
          />

          <p id="sBtnSearch">
            <a
              title={s.searchBtn}
              href="#shoplist"
              onClick={(e) => {
                e.preventDefault();
                submitSearch(area, keyword, premiumOnly);
              }}
            >
              {s.searchBtn}
            </a>
          </p>

          <p className="chk1">
            <input
              type="checkbox"
              id="chk12"
              className="selType"
              value="12"
              checked={premiumOnly}
              onChange={(e) => {
                const next = e.target.checked;
                setPremiumOnly(next);
                if (mode === 'list' && hasQuery) {
                  submitSearch(area, keyword, next);
                }
              }}
            />
            <label htmlFor="chk12">
              <Img
                src="common/img/map/search_pr_txt.png"
                width="83"
                height="12"
                alt={locale === 'en' ? 'Premium Store' : 'プレミアム店舗'}
              />
            </label>
          </p>
        </div>

        <div id="searchMapIn">
          <ul>
            {['win01', 'win08', 'win03', 'win02', 'win04', 'win05', 'win06', 'win07'].map((rid) => {
              const r = regions.find((x) => x.id === rid);
              return (
                <li key={r.id} id={r.liId}>
                  <a
                    rel="leanModal"
                    href={`.${r.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setOpenRegion(r.id);
                    }}
                  >
                    {locale === 'en' ? r.en : r.ja}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        <div
          id="lean_overlay"
          style={{
            display: openRegion ? 'block' : 'none',
            opacity: 0.55,
            background: '#000',
            zIndex: 990,
          }}
          onClick={() => setOpenRegion(null)}
        />

        {regions.map((r) => {
          const isOpen = openRegion === r.id;
          return (
            <div
              key={r.id}
              id="win"
              className={r.id}
              style={
                isOpen
                  ? {
                      display: 'block',
                      position: 'fixed',
                      top: '90px',
                      left: '50%',
                      marginLeft: '-210px',
                      zIndex: 1000,
                    }
                  : { display: 'none' }
              }
            >
              <p className="modal_close" onClick={() => setOpenRegion(null)}>
                {s.closeModal}
              </p>
              <div className="bg">
                <p className="areaname">{locale === 'en' ? r.en : r.ja}</p>
                <div className="areaBox">
                  {r.acs.map((ac) => {
                    const p = prefMap.get(String(ac));
                    return (
                      <p key={ac}>
                        <a
                          href={`?ac=${ac}#shoplist`}
                          onClick={(e) => {
                            e.preventDefault();
                            setArea(String(ac));
                            submitSearch(String(ac), keyword, premiumOnly);
                          }}
                        >
                          {locale === 'en' ? p.en : p.ja}
                        </a>
                      </p>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}

        {showCollab && (
          <p className="btn_co_room">
            <Link to="/shop/collaboroom" className="rolled">
              {locale === 'en' ? 'Collab Room' : 'コラボルーム'}
            </Link>
          </p>
        )}
      </div>
  );

  return (
    <>
      {mode === 'list' ? (
        <div className="blockSet">
          <div className="searchFrame">{searchMapJsx}</div>
        </div>
      ) : (
        searchMapJsx
      )}

      {mode === 'list' && (
        <div id="shoplist" className="blockSet">
          <p className="shop_icon">
            <span className="premium">{s.premiumBadge}</span>
            {s.premiumDesc}
          </p>
          <p className="icon_desc">
            <span className="title">{s.premiumNoteTitle}</span>
            <br />
            {s.premiumNoteBody}
          </p>

          <div className="netcafe-extra netcafe-search-bar">
            <div className="netcafe-quick-btns">
              <button
                type="button"
                className={urlParams.ac === '13' ? 'is-active' : undefined}
                onClick={() => {
                  setArea('13');
                  submitSearch('13', keyword, premiumOnly);
                }}
              >
                {s.quickTokyo}
              </button>
              <button
                type="button"
                className={urlParams.ac === '14' ? 'is-active' : undefined}
                onClick={() => {
                  setArea('14');
                  submitSearch('14', keyword, premiumOnly);
                }}
              >
                {s.quickKanagawa}
              </button>
              <button
                type="button"
                className={urlParams.ac === 'all' ? 'is-active' : undefined}
                onClick={() => {
                  setArea('all');
                  submitSearch('all', keyword, premiumOnly);
                }}
              >
                {s.quickAll}
              </button>
              {hasQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setArea('');
                    setKeyword('');
                    setPremiumOnly(false);
                    submitSearch('', '', false);
                  }}
                >
                  {s.clearFilter}
                </button>
              )}
            </div>

            {!hasQuery && <p className="netcafe-archive-note">{s.archiveNoteIdle}</p>}
            {isUnarchivedPref && <p className="netcafe-archive-note is-warn">{s.unarchivedPref(activePrefName)}</p>}
            {hasQuery && !isUnarchivedPref && filteredStores.length === 0 && (
              <p className="netcafe-archive-note is-warn">{s.noMatches}</p>
            )}
            {hasQuery && !isUnarchivedPref && filteredStores.length > 0 && (
              <p className="netcafe-archive-note">
                {s.resultSummary(
                  filteredStores.length,
                  (safePage - 1) * PAGE_SIZE + 1,
                  Math.min(safePage * PAGE_SIZE, filteredStores.length),
                  activePrefName,
                  urlParams.sk,
                  urlParams.ty.split(',').includes('12')
                )}
              </p>
            )}
          </div>

          <dl className="store_list">
            {pageItems.map((st) => (
              <dd key={st.id}>
                <h3>
                  {st.url ? (
                    <a href={st.url} target="_blank" rel="noopener noreferrer" title={st.name}>
                      {st.name}
                    </a>
                  ) : (
                    st.name
                  )}
                </h3>
                <ul className="title_list">
                  {st.isPremium && <li className="premium">{s.premiumBadge}</li>}
                </ul>
                <div className="store_info">
                  <p className="addr">
                    <span>{st.address}</span>
                    {st.tel && <span className="tel">(TEL:{st.tel})</span>}
                  </p>
                  <p className="gamepad">
                    <span>{locale === 'en' ? 'Gamepads: ' : 'パッド数：'}</span>
                    <span className="num">{st.gamepadCount}</span>
                  </p>
                </div>
              </dd>
            ))}
          </dl>

          {totalPages > 1 && (
            <div className="netcafe-extra netcafe-pager">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  document.getElementById('shoplist')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {s.prevPage}
              </button>
              <span>
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  document.getElementById('shoplist')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {s.nextPage}
              </button>
            </div>
          )}

          <p className="nolist" style={{ display: !hasQuery ? 'block' : 'none' }}>
            {s.emptyPrompt}
          </p>
        </div>
      )}
    </>
  );
}
