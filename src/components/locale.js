import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import labelsEn from '@site/src/data/labels.en.generated.json';

export const PREFECTURES = [
  { ac: 1, ja: '北海道', en: 'Hokkaido' },
  { ac: 2, ja: '青森県', en: 'Aomori' },
  { ac: 3, ja: '岩手県', en: 'Iwate' },
  { ac: 4, ja: '宮城県', en: 'Miyagi' },
  { ac: 5, ja: '秋田県', en: 'Akita' },
  { ac: 6, ja: '山形県', en: 'Yamagata' },
  { ac: 7, ja: '福島県', en: 'Fukushima' },
  { ac: 8, ja: '茨城県', en: 'Ibaraki' },
  { ac: 9, ja: '栃木県', en: 'Tochigi' },
  { ac: 10, ja: '群馬県', en: 'Gunma' },
  { ac: 11, ja: '埼玉県', en: 'Saitama' },
  { ac: 12, ja: '千葉県', en: 'Chiba' },
  { ac: 13, ja: '東京都', en: 'Tokyo' },
  { ac: 14, ja: '神奈川県', en: 'Kanagawa' },
  { ac: 15, ja: '新潟県', en: 'Niigata' },
  { ac: 16, ja: '富山県', en: 'Toyama' },
  { ac: 17, ja: '石川県', en: 'Ishikawa' },
  { ac: 18, ja: '福井県', en: 'Fukui' },
  { ac: 19, ja: '山梨県', en: 'Yamanashi' },
  { ac: 20, ja: '長野県', en: 'Nagano' },
  { ac: 21, ja: '岐阜県', en: 'Gifu' },
  { ac: 22, ja: '静岡県', en: 'Shizuoka' },
  { ac: 23, ja: '愛知県', en: 'Aichi' },
  { ac: 24, ja: '三重県', en: 'Mie' },
  { ac: 25, ja: '滋賀県', en: 'Shiga' },
  { ac: 26, ja: '京都府', en: 'Kyoto' },
  { ac: 27, ja: '大阪府', en: 'Osaka' },
  { ac: 28, ja: '兵庫県', en: 'Hyogo' },
  { ac: 29, ja: '奈良県', en: 'Nara' },
  { ac: 30, ja: '和歌山県', en: 'Wakayama' },
  { ac: 31, ja: '鳥取県', en: 'Tottori' },
  { ac: 32, ja: '島根県', en: 'Shimane' },
  { ac: 33, ja: '岡山県', en: 'Okayama' },
  { ac: 34, ja: '広島県', en: 'Hiroshima' },
  { ac: 35, ja: '山口県', en: 'Yamaguchi' },
  { ac: 36, ja: '徳島県', en: 'Tokushima' },
  { ac: 37, ja: '香川県', en: 'Kagawa' },
  { ac: 38, ja: '愛媛県', en: 'Ehime' },
  { ac: 39, ja: '高知県', en: 'Kochi' },
  { ac: 40, ja: '福岡県', en: 'Fukuoka' },
  { ac: 41, ja: '佐賀県', en: 'Saga' },
  { ac: 42, ja: '長崎県', en: 'Nagasaki' },
  { ac: 43, ja: '熊本県', en: 'Kumamoto' },
  { ac: 44, ja: '大分県', en: 'Oita' },
  { ac: 45, ja: '宮崎県', en: 'Miyazaki' },
  { ac: 46, ja: '鹿児島県', en: 'Kagoshima' },
  { ac: 47, ja: '沖縄県', en: 'Okinawa' },
];

export const REGIONS = [
  { id: 'win01', liId: 'hokkaido', ja: '北海道・東北', en: 'Hokkaido & Tohoku', acs: [1, 2, 3, 4, 5, 6, 7] },
  { id: 'win02', liId: 'kantou', ja: '関東', en: 'Kanto', acs: [8, 9, 10, 11, 12, 13, 14] },
  { id: 'win03', liId: 'hokuriku', ja: '北陸・甲信越', en: 'Hokuriku & Koshinetsu', acs: [15, 16, 17, 18, 19, 20] },
  { id: 'win04', liId: 'toukai', ja: '東海', en: 'Tokai', acs: [21, 22, 23, 24] },
  { id: 'win05', liId: 'kansai', ja: '関西', en: 'Kansai', acs: [25, 26, 27, 28, 29, 30] },
  { id: 'win06', liId: 'chugoku', ja: '中国', en: 'Chugoku', acs: [31, 32, 33, 34, 35] },
  { id: 'win07', liId: 'shikoku', ja: '四国', en: 'Shikoku', acs: [36, 37, 38, 39] },
  { id: 'win08', liId: 'kyusyu', ja: '九州・沖縄', en: 'Kyushu & Okinawa', acs: [40, 41, 42, 43, 44, 45, 46, 47] },
];

const WORDS = {
  ja: {
    siteName: '公認ネットカフェ',
    capturedLabel: 'Archive.org キャプチャ: ',
    allCaptures: '全履歴',
    missingImg: '画像なし',
    sectionLabels: {
      privilege: '公認ネットカフェ特典',
      'shop/list': '店舗検索',
      'shop/collaboroom': 'コラボルーム',
      'usage/play': 'ネットカフェ利用方法',
      'usage/whats': 'ネットカフェって？',
      'usage/find': 'お店を探そう',
      'usage/enter': '入店から着席まで',
      'notes/before': 'プレイ前のご注意',
      'notes/inform': 'お知らせ・注意事項',
      'support/QA': 'Q&A',
      'support/obstacle': '障害発生時のお願い',
      'support/inquiry': 'お問い合わせ',
      'notice/list': 'お知らせ一覧',
      'campaign/mvsd1602/ddon': 'MHF-Ｇ VS. DDON (DDON)',
      'campaign/mvsd1602/mhf-g': 'MHF-Ｇ VS. DDON (MHF-Ｇ)',
      'entry/ddon1511': 'ネットカフェイベント応募フォーム',
    },
    search: {
      prefPlaceholder: '都道府県',
      keywordPlaceholder: '店舗名・住所・キーワード',
      searchBtn: '検索',
      closeModal: '閉じる',
      premiumBadge: 'プレミアム店舗',
      premiumDesc: 'プレミアム店舗の条件を満たした公認店舗です。',
      premiumNoteTitle: '※プレミアム店舗とは',
      premiumNoteBody: '推奨スペック以上のパソコンが8台以上完備された、快適に『ドラゴンズドグマ オンライン』をプレイいただける店舗です。',
      emptyPrompt: '条件を入力して検索してください。',
      archiveNoteIdle: 'アーカイブ収録店舗（276店舗）: 東京都（195店舗）・神奈川県（81店舗）のデータが保存されています。地図または都道府県・キーワードから検索できます。',
      unarchivedPref: (prefName) =>
        `${prefName}の店舗一覧ページはWayback Machineに保存されていません（アーカイブ収録対象は東京都 195店舗・神奈川県 81店舗の計276店舗です）。`,
      noMatches: '該当するアーカイブ収録店舗が見つかりませんでした。',
      resultSummary: (total, showingFrom, showingTo, prefName, kw, prem) => {
        const parts = [];
        if (prefName) parts.push(prefName);
        if (kw) parts.push(`「${kw}」`);
        if (prem) parts.push('プレミアム店舗');
        const cond = parts.length ? `${parts.join(' / ')} : ` : '';
        return `${cond}全${total}件中 ${showingFrom}〜${showingTo}件を表示`;
      },
      quickTokyo: '東京都 (195)',
      quickKanagawa: '神奈川県 (81)',
      quickAll: '収録全店舗 (276)',
      clearFilter: '条件をリセット',
      prevPage: '前のページ',
      nextPage: '次のページ',
    },
    notices: {
      heading: 'アーカイブ収録 お知らせ全一覧',
      subtitle: (total) => `Wayback Machine に保存されている全 ${total} 件のお知らせ記事（2015/10/22〜2019/07/04）を表示しています。`,
      filterPlaceholder: 'タイトル・日付で絞り込み…',
      prevPage: '前のページ',
      nextPage: '次のページ',
      pageLabel: (p, totalPages, count) => `${p} / ${totalPages} ページ（全${count}件）`,
    },
  },
  en: {
    siteName: 'Official Net Cafe',
    capturedLabel: 'Archived capture: ',
    allCaptures: 'All captures',
    missingImg: 'Missing image',
    sectionLabels: {
      privilege: 'Net Cafe Privileges',
      'shop/list': 'Store Search',
      'shop/collaboroom': 'Collab Room',
      'usage/play': 'How to Use (Start Play)',
      'usage/whats': 'What is a Net Cafe?',
      'usage/find': 'Find a Store',
      'usage/enter': 'Entry to Seating',
      'notes/before': 'Before Playing',
      'notes/inform': 'Notices & Precautions',
      'support/QA': 'Q&A',
      'support/obstacle': 'If an Issue Occurs',
      'support/inquiry': 'Inquiries',
      'notice/list': 'Notice Archive',
      'campaign/mvsd1602/ddon': 'MHF-G vs. DDON (DDON)',
      'campaign/mvsd1602/mhf-g': 'MHF-G vs. DDON (MHF-G)',
      'entry/ddon1511': 'Net Cafe Event Entry Form',
    },
    search: {
      prefPlaceholder: 'Prefecture',
      keywordPlaceholder: 'Store name, address, keyword',
      searchBtn: 'Search',
      closeModal: 'Close',
      premiumBadge: 'Premium Store',
      premiumDesc: 'Certified stores that meet the Premium Store requirements.',
      premiumNoteTitle: '* What is a Premium Store?',
      premiumNoteBody: 'Stores equipped with 8 or more PCs meeting the recommended specs for comfortable Dragon\'s Dogma Online play.',
      emptyPrompt: 'Enter search criteria to search.',
      archiveNoteIdle: 'Archived store dataset (276 stores): Tokyo (195 stores) and Kanagawa (81 stores) were captured in Wayback Machine. Select a region, prefecture, or keyword to search.',
      unarchivedPref: (prefName) =>
        `Store listings for ${prefName} were not captured in Wayback Machine (archived coverage includes Tokyo: 195 stores and Kanagawa: 81 stores, 276 total).`,
      noMatches: 'No archived stores matched your filter.',
      resultSummary: (total, showingFrom, showingTo, prefName, kw, prem) => {
        const parts = [];
        if (prefName) parts.push(prefName);
        if (kw) parts.push(`"${kw}"`);
        if (prem) parts.push('Premium only');
        const cond = parts.length ? `${parts.join(' / ')} — ` : '';
        return `${cond}Showing ${showingFrom}–${showingTo} of ${total} stores`;
      },
      quickTokyo: 'Tokyo (195)',
      quickKanagawa: 'Kanagawa (81)',
      quickAll: 'All Archived (276)',
      clearFilter: 'Reset',
      prevPage: 'Previous',
      nextPage: 'Next',
    },
    notices: {
      heading: 'Full Archived Notice Index',
      subtitle: (total) => `Browsing all ${total} archived Net Cafe notice articles (2015/10/22 – 2019/07/04) preserved from Wayback Machine.`,
      filterPlaceholder: 'Filter by title or date…',
      prevPage: 'Previous',
      nextPage: 'Next',
      pageLabel: (p, totalPages, count) => `Page ${p} of ${totalPages} (${count} notices)`,
    },
  },
};

export function useLocale() {
  const { i18n } = useDocusaurusContext();
  const locale = i18n?.currentLocale === 'en' ? 'en' : 'ja';
  return {
    locale,
    words: WORDS[locale],
    trLabel: (s) => (locale === 'en' ? labelsEn[s] || s : s),
    prefectures: PREFECTURES,
    regions: REGIONS,
  };
}
