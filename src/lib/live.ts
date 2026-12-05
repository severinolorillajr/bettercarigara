// Live data from the BetterGov.ph APIs, shared by the full pages and their
// previews on the home page. Each loader runs once per visit: going from the
// home page to a page reuses the same request.

async function getJson(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

// Remembers a loader's promise; a failed load is forgotten so it can retry.
function once<T>(load: () => Promise<T>): () => Promise<T> {
  let p: Promise<T> | undefined;
  return () =>
    (p ??= load().catch(e => {
      p = undefined;
      throw e;
    }));
}

/* ---------------------------------------------------------------- Budget */

export const GAA = 'https://budget.bettergov.ph/api/v1/gaa';
export const GAA_YEARS = [
  '2020',
  '2021',
  '2022',
  '2023',
  '2024',
  '2025',
  '2026',
];
const PLACE = 'Carigara';

export type GaaRow = {
  fam_key: string;
  name: string;
  department: string;
  years: Record<string, { amount: number }>;
};

// The GAA has no place filter, and /gaa/search stops at 100 results, so every
// department's programs are searched by name (as transparency-portal does).
export const loadGaa = once(async (): Promise<GaaRow[]> => {
  const departments = await getJson(`${GAA}/departments`);
  const lists = await Promise.all(
    (departments.data as { id: string }[]).map(d =>
      // ponytail: one page of 500 per department; DPWH matches ~200.
      getJson(`${GAA}/departments/${d.id}/programs?q=${PLACE}&limit=500`)
    )
  );
  return lists.flatMap(l => l.data as GaaRow[]);
});

// A year counts only where its amount is above zero: the API carries a
// project's lines into later years at ₱0.
export const funded = (r: GaaRow) =>
  GAA_YEARS.filter(y => r.years[y]?.amount > 0);

// ponytail: the API finds lines by title text, not by town. A title that only
// uses "Carigara" inside a road's name (Palo-Carigara-Ormoc Rd, or
// "Palo - Carigara - Ormoc" in the GAA) is a road running through, mostly
// outside, the town. Switch to the API's place filter once it exists
// (transparency-portal docs/api.md#gaps).
export const THROUGH_ROAD = /-\s*Carigara\s*(-|Rd|Road|National Road)/;

// Categorical slots 1-6 of the dataviz reference palette, in its fixed order
// (validated for adjacent CVD separation). Color follows the category.
export const BUDGET_CATEGORIES = [
  { key: 'roads', name: 'Roads & bridges', color: '#2a78d6' },
  { key: 'flood', name: 'Flood control & drainage', color: '#eb6834' },
  { key: 'buildings', name: 'Buildings & facilities', color: '#1baf7a' },
  { key: 'water', name: 'Water & power', color: '#eda100' },
  { key: 'health', name: 'Health', color: '#e87ba4' },
  { key: 'other', name: 'Studies & other', color: '#008300' },
] as const;
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

// ponytail: sorted by title keywords, first match wins. Good enough for ~30
// lines; a line that lands wrong gets a keyword here.
const RULES: [BudgetCategory['key'], RegExp][] = [
  ['other', /feasibility|stud(y|ies)/i],
  ['health', /hospital|health/i],
  ['flood', /flood|embankment|drainage|seawall|revetment/i],
  ['water', /water|solar|electri|light/i],
  ['buildings', /building|covered court|school|arch|facility|hall|gym/i],
  ['roads', /road|bridge|\bbr\.|street|concret|fmr|chainage/i],
];

export const categorize = (title: string): BudgetCategory => {
  const key = RULES.find(([, re]) => re.test(title))?.[0] ?? 'other';
  return BUDGET_CATEGORIES.find(c => c.key === key)!;
};

/* ---------------------------------------------------------------- Audits */

export const AUDITS_SITE = 'https://audits.bettergov.ph';
export const AUDITS_SLUG = 'mun-carigara-leyte';

export type AuditYear = {
  fy: number;
  revenue: number | null;
  expenses: number | null;
  surplus: number | null;
  assets: number | null;
};
export type AuditOpinion = { fy: number; opinion: string };

export const loadAuditSummary = once(async () => {
  const d = (await getJson(`${AUDITS_SITE}/api/v1/lgus/${AUDITS_SLUG}`)).data;
  return {
    years: d.timeline_financials as AuditYear[],
    opinions: d.audit_opinions as AuditOpinion[],
  };
});

/* -------------------------------------------------------------- Projects */

export const DPWH_API =
  'https://api.dpwh.bettergov.ph/projects?search=carigara&limit=500';
export const DPWH_PROJECT = 'https://transparency.bettergov.ph/dpwh/projects/';

// ponytail: the API has no town filter, so a project counts as in Carigara
// when its description names Carigara as a place (", CARIGARA, LEYTE" or
// "BRGY. X, CARIGARA"), not inside a road name like Palo-Carigara-Ormoc Road.
// The matches' coordinates all fall in the town; switch to a boundary check
// if the API ever offers one.
export const IN_TOWN = /(^|,)\s*CARIGARA\s*(,|$)/i;

export type Project = {
  contractId: string;
  description: string;
  category: string;
  status: string;
  budget: number;
  // null until the contract is awarded
  contractor: string | null;
  infraYear: string;
  startDate: string | null;
  completionDate: string | null;
  sourceOfFunds: string;
  latitude: number | null;
  longitude: number | null;
};

export const loadProjects = once(
  async (): Promise<Project[]> => (await getJson(DPWH_API)).data.data
);

// Categorical slots 1-6 of the dataviz palette, as on the budget page.
export const PROJECT_CATEGORIES = [
  { name: 'Roads', color: '#2a78d6', match: /road/i },
  { name: 'Flood control', color: '#eb6834', match: /flood/i },
  { name: 'Buildings', color: '#1baf7a', match: /building/i },
  { name: 'Water', color: '#eda100', match: /water/i },
  { name: 'Bridges', color: '#e87ba4', match: /bridge/i },
  { name: 'Other', color: '#008300', match: /./ },
];
export const categoryOf = (p: Project) =>
  PROJECT_CATEGORIES.find(c => c.match.test(p.category))!;

/* ----------------------------------------------------------- Procurement */

// PhilGEPS contract awards, from the search index behind
// transparency.bettergov.ph (github.com/bettergovph/transparency-dashboard,
// MIT).
const HOST = 'https://search2.bettergov.ph/indexes';
// ponytail: the search-only key transparency.bettergov.ph ships in its own
// browser bundle (VITE_MEILISEARCH_API_KEY). It is public by design but not
// documented; if BetterGov rotates it, copy the new one from their site.
const KEY = '307c9f43a066a443cc37d62b45fa47fde2b39f765139dd964ea151daed65f55c';
export const PROCUREMENT_SITE = 'https://transparency.bettergov.ph';
// The municipality buys under two names; the second is its Bids and Awards
// Committee, listed separately from 2025.
export const LGU = [
  'MUNICIPALITY OF CARIGARA, LEYTE',
  'MUNICIPALITY OF CARIGARA - BIDS AND AWARDS COMMITTEE',
];

export type Award = {
  id: string;
  notice_title: string;
  awardee_name: string;
  organization_name: string;
  business_category: string;
  contract_amount: string;
  award_date: string;
};
export type Org = {
  organization_name: string;
  count: number;
  total: number;
  start_date: string;
  end_date: string;
};

export async function search<T>(index: string, body: object): Promise<T[]> {
  return (
    await getJson(`${HOST}/${index}/search`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
  ).hits;
}

const list = (names: string[]) => names.map(n => JSON.stringify(n)).join(', ');

// Newest first.
export const loadAwards = once(async () => {
  const filter = `organization_name IN [${list(LGU)}]`;
  // ponytail: one page of 1,000; the municipality has ~770 awards.
  const rows = await search<Award>('philgeps', {
    q: '',
    filter,
    sort: ['award_date:desc'],
    limit: 1000,
  }).catch(() =>
    // The index may not allow sorting; order it here instead.
    search<Award>('philgeps', { q: '', filter, limit: 1000 })
  );
  return rows.sort((a, b) => b.award_date.localeCompare(a.award_date));
});

export const awardPhp = (a: Award) => Number(a.contract_amount) || 0;

/* ------------------------------------------------------------- Officials */

// Election winners and vote counts from Dynasties by BetterGov.ph
// (dynasties.bettergov.ph, CC0), built on the Open Halalan dataset.
export const DYNASTIES = 'https://dynasties.bettergov.ph';

export type Candidate = {
  person_id: string;
  display_name: string;
  party: string;
  votes: number | null;
  won: number;
};
export type Contest = {
  id: string;
  year: number;
  position: string;
  district: string;
  seats: number;
  candidates: Candidate[];
  margin: number | null;
};

export const loadContests = once(
  async (): Promise<Contest[]> =>
    (
      await getJson(
        `${DYNASTIES}/api/v1/contests?province=leyte&town=carigara&candidates=1&limit=100`
      )
    ).data.contests
);

export const byVotes = (a: Candidate, b: Candidate) =>
  (b.votes ?? 0) - (a.votes ?? 0);
export const winners = (c?: Contest) =>
  (c?.candidates ?? []).filter(x => x.won).sort(byVotes);
// "ULPIANO UY ARPON JR" -> "Ulpiano Uy Arpon Jr", keeping roman numerals.
export const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s.'-])\p{L}/gu, c => c.toUpperCase())
    .replace(/\b(Ii|Iii|Iv)\b/g, r => r.toUpperCase());
