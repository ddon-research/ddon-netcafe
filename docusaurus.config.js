// @ts-check
// The DDON Certified Net Cafe Official Site preservation (netcafe.dd-on.jp/).
// GitHub Pages serves it at https://ddon-research.github.io/ddon-netcafe/ .
import { themes as prismThemes } from 'prism-react-renderer';

const baseUrl = process.env.DDON_NETCAFE_BASE_URL || '/ddon-netcafe/';
const english = process.env.DOCUSAURUS_CURRENT_LOCALE === 'en';
const membersHref = 'https://ddon-research.github.io/ddon-members/' + (english ? 'en/' : '');
const newsHref = 'https://ddon-research.github.io/ddon-news/' + (english ? 'en/' : '');
const manualHref = 'https://ddon-research.github.io/ddon-manual/' + (english ? 'en/' : '');
const shopHref = 'https://ddon-research.github.io/ddon-shop/' + (english ? 'en/' : '');
const startingHref = 'https://ddon-research.github.io/ddon-starting/' + (english ? 'en/' : '');
const mediaHref = 'https://ddon-research.github.io/ddon-media/?lang=' + (english ? 'en' : 'ja');

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: english
    ? "Dragon's Dogma Online (DDON) Certified Net Cafe Official Site"
    : '『ドラゴンズドグマ オンライン』公認ネットカフェ 公式サイト：CAPCOM',
  tagline: "Dragon's Dogma Online Certified Net Cafe Official Site (preserved)",
  favicon: 'favicon.ico',
  url: 'https://ddon-research.github.io',
  baseUrl,
  organizationName: 'ddon-research',
  projectName: 'ddon-netcafe',
  trailingSlash: false,
  onBrokenLinks: 'throw',
  baseUrlIssueBanner: false,
  onBrokenAnchors: 'warn',
  markdown: { hooks: { onBrokenMarkdownLinks: 'throw' } },
  i18n: {
    defaultLocale: 'ja',
    locales: ['ja', 'en'],
    localeConfigs: {
      ja: { label: '日本語', htmlLang: 'ja' },
      en: { label: 'English', htmlLang: 'en' },
    },
  },
  headTags: english
    ? []
    : [
        {
          tagName: 'script',
          attributes: { type: 'text/javascript' },
          innerHTML:
            "(function(){try{var p=localStorage.getItem('ddon-locale');if(p==='ja')return;if(p!=='en'){var l=(navigator.languages&&navigator.languages[0])||navigator.language||'';if(/^ja\\b/i.test(l))return;}var b=" +
            JSON.stringify(baseUrl) +
            ",q=location.pathname;if(q===b.slice(0,-1))q=b;if(q.indexOf(b)!==0)return;var r=q.slice(b.length);if(r==='en'||r.indexOf('en/')===0)return;location.replace(b+'en/'+r+location.search+location.hash);}catch(e){}})();",
        },
      ],
  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          editUrl: undefined,
          showLastUpdateTime: false,
          breadcrumbs: false,
        },
        blog: false,
        theme: { customCss: ['./src/css/custom.css', './src/css/netcafe.generated.css'] },
        sitemap: false,
      }),
    ],
  ],
  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: { defaultMode: 'light', disableSwitch: true, respectPrefersColorScheme: false },
      navbar: {
        items: [
          { type: 'custom-membersDropdown', href: membersHref, label: english ? 'Members Site' : 'メンバーサイト', position: 'left', className: 'gnavi-tab' },
          { type: 'custom-newsDropdown', href: newsHref, label: english ? 'Lestania News' : 'レスタニアニュース', position: 'left', className: 'gnavi-tab' },
          { type: 'custom-manualPlatformDropdown', href: manualHref, label: english ? 'Play Manual' : 'プレイマニュアル', position: 'left', className: 'gnavi-tab' },
          { type: 'custom-shopDropdown', href: shopHref, label: english ? 'Shop & Goods' : 'ショップ＆グッズ', position: 'left', className: 'gnavi-tab' },
          { type: 'custom-startingDropdown', href: startingHref, label: english ? 'Starting Guide' : 'ゲームの始め方', position: 'left', className: 'gnavi-tab gnavi-current', activeBaseRegex: '.*' },
          { href: mediaHref, label: english ? 'Media' : 'メディア', position: 'left', className: 'gnavi-tab' },
          { type: 'localeDropdown', position: 'right', className: 'gnavi-tab gnavi-simple' },
        ],
      },
      prism: { theme: prismThemes.github },
    }),
};

export default config;
