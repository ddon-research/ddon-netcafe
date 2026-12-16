# ddon-netcafe

The Certified Net Cafe Official Site (`netcafe.dd-on.jp/`) of *Dragon's Dogma Online* (『ドラゴンズドグマ オンライン』公認ネットカフェ 公式サイト), rebuilt from the Wayback Machine archives as a bilingual Docusaurus site.

## The source: `archive/`

`archive/` holds byte-exact captures from the Wayback Machine (`netcafe.dd-on.jp`, pre-EOS captures filtered to exclude IIS soft-404s and bogus fallback routes), unchanged:

- `archive/index.html`, `archive/privilege/index.html`, `archive/usage/play.html`: top page, Certified Net Cafe privileges/bonuses, and how-to-play guide;
- `archive/shop/list.html`, `archive/shop/list.ac13.html`, `archive/shop/list.ac14.html`, `archive/shop/collaboroom.html`: Certified Net Cafe store search UI, Tokyo (`ac=13`) and Kanagawa (`ac=14`) store query captures, and Collaboroom guide (`2019-05-07` non-refresh capture);
- `archive/notes/`: pre-visit notes (`before.html`) and store information (`inform.html`);
- `archive/support/`: Q&A (`QA.html`), obstacle/troubleshooting (`obstacle.html`), and inquiry forms (`inquiry.html`, `inquiry.trouble.html`);
- `archive/notice/`: notice index (`list.html`) and **110** archived Net Cafe notice articles (`notice*.html`);
- `archive/campaign/mvsd1602/` & `archive/entry/ddon1511.html`: campaign and entry pages;
- `archive/common/`, `archive/top/`, `archive/privilege/`, `archive/shop/`, `archive/usage/`, `archive/notes/`, `archive/support/`, `archive/notice/`, `archive/campaign/`, `archive/entry/`: original stylesheets, scripts, `common/img/favicon.ico`, and valid images;
- `archive/SOURCES.tsv`: each archived file's original host, Wayback Machine capture timestamp, and snapshot URL.

## Recovered assets: `recovered/`

Six UI sprites that returned IIS 404 HTML pages on `netcafe.dd-on.jp` were recovered byte-exact from sibling DDON Capcom archives (`ddon-members` / `ddon-starting`), leaving `archive/` untouched:

- `recovered/common/img/icon/{icon_circle,icon_cross,icon_question}.png`
- `recovered/common/img/parts/_parts_ui_breadcrumb_next.png`
- `recovered/notice/img/parts/_parts_border.gif` & `_parts_informationArticle_h4.jpg`
- `recovered/SOURCES.md`: exact source file paths, byte sizes, and SHA-256 checksums.

## The port: a Docusaurus site

Everything outside `archive/` and `recovered/` is the port, generated from `archive/` by `tools/port.mjs`:

```sh
npm ci
npm run port    # archive/ (+ recovered/) -> docs/, static/img, src/css/netcafe.generated.css
npm run build   # build ja + en, then check-external and check-text
npm run serve   # local preview
```

`npm run build` fails if the built site makes any unexpected external request (`tools/check-external.mjs`) or if any archived Japanese page diverges from its archived text (`tools/check-text.mjs`).

## Sibling Archives

- [Official Site & Starting Guide (`ddon-starting`)](https://ddon-research.github.io/ddon-starting/)
- [Members Site (`ddon-members`)](https://ddon-research.github.io/ddon-members/)
- [Lestania News (`ddon-news`)](https://ddon-research.github.io/ddon-news/)
- [Play Manual (`ddon-manual`)](https://ddon-research.github.io/ddon-manual/)
- [Shop & Goods (`ddon-shop`)](https://ddon-research.github.io/ddon-shop/)
- [Certified Net Cafe (`ddon-netcafe`)](https://ddon-research.github.io/ddon-netcafe/)

## Deploy

GitHub Pages serves the site at <https://ddon-research.github.io/ddon-netcafe/> (`baseUrl` `/ddon-netcafe/`). [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds, verifies, and deploys `build/` via GitHub Actions on push to `main`.

## Licence

The Certified Net Cafe site copy, notices, screenshots, and web graphics are Capcom's (© CAPCOM CO., LTD.), kept here for preservation from Web Archive captures. The site's own code (everything outside `archive/` and `recovered/`) is MIT ([`LICENSE`](LICENSE)).
