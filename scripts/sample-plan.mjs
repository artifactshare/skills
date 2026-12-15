/**
 * Which showcase samples scripts/build-samples.mjs bundles, and with which titles: the seven
 * documents of carbon, fluent and dads in Japanese and English.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The seven showcase documents of carbon, fluent and dads, in Japanese and English.
// samples/<skill>/body-<body>.html becomes samples/<skill>/sample-<name>.html (lang ja), and
// samples/<skill>/en/body-<body>.html becomes samples/<skill>/en/sample-<name>.html (lang en).
// An English body that does not exist yet is skipped, so the Japanese build never waits on it.
// carbon adds the dashboard in g100 and fluent in the dark theme; dads uses the blue palette.
export const SAMPLE_SETS = {
  carbon: {
    themeArg: ['--theme', 'white'],
    samples: [
      { name: 'report', type: 'doc', title: { ja: '2026年度 上期 営業活動報告書', en: 'FY2026 first-half sales report' } },
      { name: 'proposal', type: 'doc', title: { ja: '経費精算システムの刷新についてのご提案', en: 'Proposal to replace the expense reimbursement system' } },
      { name: 'minutes', type: 'doc', title: { ja: '第12回 業務改善委員会 議事録', en: 'Operations Improvement Committee, meeting 12: minutes' } },
      { name: 'guide', type: 'doc', title: { ja: '在宅勤務の手引き（2026年版）', en: 'Remote work guide (2026 edition)' } },
      { name: 'dashboard', type: 'dashboard', title: { ja: '営業本部 月次KPI（2026年11月）', en: 'Sales Division monthly KPIs (November 2026)' }, script: 'dashboard-filter.js' },
      { name: 'dashboard-g100', body: 'dashboard', type: 'dashboard', themeArg: ['--theme', 'g100'], title: { ja: '営業本部 月次KPI（2026年11月）', en: 'Sales Division monthly KPIs (November 2026)' }, script: 'dashboard-filter.js' },
      { name: 'slides', type: 'slides', title: { ja: '下期の営業施策と追加投資のお願い', en: 'Second-half sales plan and request for additional investment' } },
      { name: 'mockup', type: 'mockup', title: { ja: '経費・稟議の申請（業務画面モック）', en: 'Expense and approval requests (app mockup)' }, script: 'mockup-behavior.js' },
    ],
  },
  fluent: {
    themeArg: ['--theme', 'light'],
    samples: [
      { name: 'report', type: 'doc', title: { ja: '2026年度 上期 営業活動報告書', en: 'FY2026 first-half sales report' } },
      { name: 'proposal', type: 'doc', title: { ja: '経費精算システムの刷新についてのご提案', en: 'Proposal to replace the expense reimbursement system' } },
      { name: 'minutes', type: 'doc', title: { ja: '第12回 業務改善委員会 議事録', en: 'Operations Improvement Committee, meeting 12: minutes' } },
      { name: 'guide', type: 'doc', title: { ja: '在宅勤務の手引き（2026年版）', en: 'Remote work guide (2026 edition)' } },
      { name: 'dashboard', type: 'dashboard', title: { ja: '営業本部 月次KPI（2026年11月）', en: 'Sales Division monthly KPIs (November 2026)' }, script: 'dashboard-filter.js' },
      { name: 'dashboard-dark', body: 'dashboard', type: 'dashboard', themeArg: ['--theme', 'dark'], title: { ja: '営業本部 月次KPI（2026年11月）', en: 'Sales Division monthly KPIs (November 2026)' }, script: 'dashboard-filter.js' },
      { name: 'slides', type: 'slides', title: { ja: '下期の営業施策と追加投資のお願い', en: 'Second-half sales plan and request for additional investment' } },
      { name: 'mockup', type: 'mockup', title: { ja: '経費・稟議の申請（業務画面モック）', en: 'Expense and approval requests (app mockup)' }, script: 'mockup-behavior.js' },
    ],
  },
  dads: {
    themeArg: ['--palette', 'blue'],
    samples: [
      { name: 'report', type: 'doc', title: { ja: '2026年度 上期 営業活動報告書', en: 'FY2026 first-half sales report' } },
      { name: 'proposal', type: 'doc', title: { ja: '経費精算システムの刷新についてのご提案', en: 'Proposal to replace the expense reimbursement system' } },
      { name: 'minutes', type: 'doc', title: { ja: '第12回 業務改善委員会 議事録', en: 'Operations Improvement Committee, meeting 12: minutes' } },
      { name: 'guide', type: 'doc', title: { ja: '在宅勤務の手引き（2026年版）', en: 'Remote work guide (2026 edition)' } },
      { name: 'dashboard', type: 'dashboard', title: { ja: '営業本部 月次KPI（2026年11月）', en: 'Sales Division monthly KPIs (November 2026)' }, script: 'dashboard-filter.js' },
      { name: 'slides', type: 'slides', title: { ja: '下期の営業施策と追加投資のお願い', en: 'Second-half sales plan and request for additional investment' } },
      { name: 'mockup', type: 'mockup', title: { ja: '経費・稟議の申請（業務画面モック）', en: 'Expense and approval requests (app mockup)' }, script: 'mockup-behavior.js' },
    ],
  },
};

export const LANGS = ['ja', 'en'];

/** The folder of a skill's samples in one language: samples/<skill>/ for ja, samples/<skill>/<lang>/ otherwise. */
export function sampleDir(root, skill, lang) {
  return lang === 'ja' ? path.join(root, 'samples', skill) : path.join(root, 'samples', skill, lang);
}

/**
 * The bundler runs for every sample of every skill and language whose body exists. A Japanese
 * body must exist; a missing English body (or behavior script) is skipped and reported in `skipped`.
 */
export function samplePlan(root = rootDir) {
  const runs = [];
  const skipped = [];
  for (const [skill, set] of Object.entries(SAMPLE_SETS)) {
    for (const lang of LANGS) {
      const dir = sampleDir(root, skill, lang);
      for (const sample of set.samples) {
        const input = path.join(dir, `body-${sample.body ?? sample.name}.html`);
        const script = sample.script ? path.join(dir, sample.script) : '';
        const missing = [input, script].filter((file) => file && !fs.existsSync(file));
        if (missing.length) {
          if (lang === 'ja') throw new Error(`missing Japanese sample source: ${missing.map((f) => path.relative(root, f)).join(', ')}`);
          skipped.push(`${skill}/${lang}/${sample.name}`);
          continue;
        }
        runs.push({
          skill,
          lang,
          name: sample.name,
          output: path.join(dir, `sample-${sample.name}.html`),
          args: [
            '--type',
            sample.type,
            ...(sample.themeArg ?? set.themeArg),
            '--title',
            sample.title[lang],
            '--lang',
            lang,
            '--input',
            input,
            ...(script ? ['--script', script] : []),
            '--output',
            path.join(dir, `sample-${sample.name}.html`),
          ],
        });
      }
    }
  }
  return { runs, skipped };
}
