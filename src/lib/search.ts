export interface SearchPage {
  url: string;
  name: string;
  description: string;
  category: string;
  /** Extra words people may type that the page itself does not use. */
  keywords?: string;
  /** Plain text of the page body. */
  text?: string;
}

export interface SearchResult {
  page: SearchPage;
  /** The sentence that matched, when the name and description did not. */
  excerpt?: string;
}

// Words that say nothing about the topic, in English and Filipino.
const STOP = new Set(
  (
    'a an and are can carigara do does for from get how i in is it me my need ' +
    'of on or the to want what when where which who with you your ' +
    'ako ang ano ba kumuha mga ng paano po sa saan'
  ).split(' ')
);

// Everyday words, in Filipino, Waray or English, and what our pages say.
const SYNONYMS: Record<string, string[]> = {
  amilyar: ['real property tax'],
  ambulansya: ['ambulance'],
  ayuda: ['relief', 'crisis aid', 'assistance'],
  bagyo: ['typhoon', 'storm'],
  baha: ['flood'],
  balay: ['house', 'housing'],
  basura: ['garbage'],
  brownout: ['electric'],
  bulong: ['medicine'],
  buwis: ['tax'],
  cedula: ['community tax'],
  daycare: ['day care'],
  eskwela: ['school'],
  gamot: ['medicine'],
  iskolar: ['scholarship'],
  kalsada: ['road'],
  kasal: ['marriage'],
  kapanganakan: ['birth'],
  kuryente: ['electric'],
  linog: ['earthquake'],
  lindol: ['earthquake'],
  lupa: ['land'],
  merkado: ['market'],
  negosyo: ['business'],
  ospital: ['hospital'],
  palengke: ['market'],
  pangisda: ['fishing'],
  patubig: ['irrigation', 'water'],
  reklamo: ['complaint'],
  rubbish: ['garbage'],
  sedula: ['community tax'],
  sunog: ['fire'],
  trabaho: ['job'],
  trash: ['garbage'],
  tubig: ['water'],
  wedding: ['marriage'],
};

const normalize = (s: string) =>
  ' ' +
  s
    .normalize('NFD')
    .replace(/[̀-ͯ'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// Matching is by word beginning, so dropping the plural is enough stemming.
const singular = (w: string) =>
  w.length > 4 && w.endsWith('ies')
    ? w.slice(0, -3)
    : w.length > 3 && /[^s]s$/.test(w)
      ? w.slice(0, -1)
      : w;

const FIELDS = [
  ['name', 12],
  ['keywords', 8],
  ['description', 5],
  ['category', 4],
] as const;

type Indexed = Record<(typeof FIELDS)[number][0] | 'text', string>;
const cache = new WeakMap<SearchPage, Indexed>();
const indexed = (p: SearchPage): Indexed => {
  let i = cache.get(p);
  if (!i) {
    i = {
      name: normalize(p.name),
      keywords: normalize(p.keywords ?? ''),
      description: normalize(p.description),
      category: normalize(p.category),
      text: normalize(p.text ?? ''),
    };
    cache.set(p, i);
  }
  return i;
};

const scoreTerm = (i: Indexed, term: string) => {
  const needle = ' ' + term;
  let score = 0;
  for (const [field, weight] of FIELDS) {
    if (i[field].includes(needle)) score += weight;
  }
  return score + Math.min(i.text.split(needle).length - 1, 8) / 2;
};

const excerptFor = (text: string, terms: string[]) => {
  const line = text
    .split('\n')
    .find(l => terms.some(t => normalize(l).includes(' ' + t)));
  if (!line || line.length <= 180) return line;
  const at = line.toLowerCase().search(new RegExp(`\\b(${terms.join('|')})`));
  const start = Math.max(0, line.lastIndexOf(' ', Math.max(0, at - 60)));
  return `${start ? '…' : ''}${line.slice(start, start + 180).trim()}…`;
};

/**
 * Finds pages containing every word typed. If no page has them all, returns
 * the pages with the most of them and sets `partial`.
 *
 * ponytail: scans every page on each keystroke and does not forgive typos.
 * Fine for a few hundred pages; use a library such as MiniSearch past that.
 */
export function searchPages(
  pages: SearchPage[],
  query: string
): { results: SearchResult[]; partial: boolean } {
  const words = normalize(query).trim().split(' ').filter(Boolean);
  const useful = words.filter(w => !STOP.has(w));
  const terms = (useful.length ? useful : words).map(w => [
    singular(w),
    ...(SYNONYMS[w] ?? []),
  ]);
  if (!terms.length) return { results: [], partial: false };

  const hits = pages
    .map(page => {
      const i = indexed(page);
      const scores = terms.map(alts =>
        Math.max(...alts.map(t => scoreTerm(i, t)))
      );
      return {
        page,
        matched: scores.filter(Boolean).length,
        score: scores.reduce((a, b) => a + b, 0),
      };
    })
    .filter(h => h.matched);
  const most = Math.max(0, ...hits.map(h => h.matched));
  const flat = terms.flat();

  return {
    partial: most > 0 && most < terms.length,
    results: hits
      .filter(h => h.matched === most)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map(({ page }) => {
        const shown = normalize(`${page.name} ${page.description}`);
        return {
          page,
          excerpt:
            page.text && !flat.some(t => shown.includes(' ' + t))
              ? excerptFor(page.text, flat)
              : undefined,
        };
      }),
  };
}

/** Markdown to plain text, one line per block, without the source list. */
export const markdownToText = (md: string) =>
  md
    .split(/^\*\*Sources\*\*/m)[0]
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[|\s:-]+$/gm, '\n')
    .replace(/^[ \t]*\|[ \t]*(.*?)[ \t]*\|[ \t]*$/gm, '\n$1\n')
    .replace(/\s*\|\s*/g, ' · ')
    .replace(/[*_`]+/g, '')
    .replace(/^(#+|>|-|\d+\.)\s+/gm, '\n')
    .split(/\n\s*\n/)
    .map(block => block.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
