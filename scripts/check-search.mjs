// Runs real questions against the real pages: npm run check:search
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import * as yaml from 'js-yaml';
import { markdownToText, searchPages } from '../src/lib/search.ts';

const pages = ['services', 'government'].flatMap(section =>
  readdirSync(`content/${section}`).flatMap(category => {
    const dir = `content/${section}/${category}`;
    const index = yaml.load(readFileSync(`${dir}/index.yaml`, 'utf8'));
    return index.pages.map(p => ({
      url: `/${section}/${category}/${p.slug}`,
      name: p.name,
      description: p.description ?? '',
      category: category.replaceAll('-', ' '),
      text: existsSync(`${dir}/${p.slug}.md`)
        ? markdownToText(readFileSync(`${dir}/${p.slug}.md`, 'utf8'))
        : undefined,
    }));
  })
);

// What someone types, and a page that must be in the first three results.
const CASES = {
  'birth certificate': 'get-copies-of-birth',
  'how to get a birth certificate': 'get-copies-of-birth',
  garbage: 'garbage-waste-disposal',
  basura: 'garbage-waste-disposal',
  'business permit': 'apply-for-barangay-clearance',
  'dog bite': 'go-to-the-local-hospital',
  OSPITAL: 'go-to-the-local-hospital',
  ayuda: 'receive-relief-goods',
  scholarship: 'apply-for-local-scholarships',
  cedula: 'community-tax',
  'senior citizen id': 'apply-for-senior-citizen',
  flood: 'hazard-map',
  'zonal value': 'zonal-values',
  kasal: 'get-a-marriage-license',
  trabaho: 'jobs-employment',
  'water connection': 'request-access-to-barangay-water',
  'building permit': 'get-a-building-permit',
  dengue: 'join-health-programs',
  tricycle: 'get-a-tricycle',
  'pay property tax': 'taxes-property',
  'damaged road': 'report-damaged-roads',
  fiesta: 'join-trade-fairs',
};

let failed = 0;
for (const [query, want] of Object.entries(CASES)) {
  const top = searchPages(pages, query).results.slice(0, 3);
  const ok = top.some(r => r.page.url.includes(want));
  if (!ok) failed++;
  if (!ok || process.argv.includes('-v')) {
    console.log(
      ok ? 'ok  ' : 'FAIL',
      query,
      '→',
      top.map(r => r.page.name)
    );
  }
}
assert.equal(failed, 0, `${failed} searches missed their page`);

assert.equal(
  markdownToText(
    '# A\n\n| B | [C](/x) |\n| --- | --- |\n| D | **E** |\n\n**Sources**\n- F'
  ),
  'A\nB · C\nD · E'
);
assert.deepEqual(searchPages(pages, '  ').results, []);
assert.deepEqual(searchPages(pages, 'zzzqqq').results, []);
assert.equal(searchPages(pages, 'birth zzzqqq').partial, true);
assert.ok(searchPages(pages, 'a(b*[').results.length >= 0);
console.log(
  `Search ok: ${pages.length} pages, ${Object.keys(CASES).length} questions`
);
