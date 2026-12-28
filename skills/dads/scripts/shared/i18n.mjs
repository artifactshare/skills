/**
 * The words a bundler writes itself (contents, deck controls, chart tables, status), in the
 * document's language. Shared by the design-system skills (src/shared/, copied into each skill's
 * scripts/shared/). `--lang ja` (the default) keeps the Japanese words; any other language gets
 * the English ones, and the page's <html lang> is the code the author gave.
 */

const JA = {
  title: '文書',
  toc: '目次',
  table: '表',
  slide: 'スライド',
  deckNav: 'スライドの操作',
  deckPosition: 'スライドの位置',
  prevSlide: '前のスライド',
  nextSlide: '次のスライド',
  legend: '凡例',
  chart: 'グラフ',
  meter: 'メーター',
  dataTable: 'データ表',
  dataOf: (caption) => `「${caption}」のデータ`,
  share: '構成比',
  target: '目標',
  trend: '推移',
  listSeparator: '、',
  noteSeparator: '・',
  presence: '在席状況',
  status: { success: '良好', warning: '注意', danger: '要対応' },
};

const EN = {
  title: 'Document',
  toc: 'Contents',
  table: 'Table',
  slide: 'slide',
  deckNav: 'Slide controls',
  deckPosition: 'Slide position',
  prevSlide: 'Previous slide',
  nextSlide: 'Next slide',
  legend: 'Legend',
  chart: 'Chart',
  meter: 'Meter',
  dataTable: 'Data table',
  dataOf: (caption) => `Data for "${caption}"`,
  share: 'Share',
  target: 'Target',
  trend: 'Trend',
  listSeparator: ', ',
  noteSeparator: ' · ',
  presence: 'Presence',
  status: { success: 'On track', warning: 'At risk', danger: 'Action needed' },
};

const LANG = /^[a-z]{2,3}(-[a-z0-9]{1,8})*$/i;

/** Check a `--lang` value: a BCP 47 language tag such as ja, en or en-US. */
export function checkLang(lang) {
  if (!LANG.test(String(lang))) throw new Error(`--lang must be a language tag such as ja or en, not "${lang}"`);
  return lang;
}

export const isJapanese = (lang = 'ja') => /^ja\b/i.test(String(lang));

/** The bundler's own words for a page in `lang`. */
export function words(lang = 'ja') {
  return isJapanese(lang) ? JA : EN;
}
