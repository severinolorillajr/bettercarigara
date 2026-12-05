import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ExternalLink,
  FileText,
  HardHat,
  Search,
  ShoppingCart,
  Users,
} from 'lucide-react';
import SEO from '../components/SEO';
import {
  fmtInt,
  fmtPhpCompact,
  fmtPhpExact,
} from '../vendor/bettergov-audits/utils/format';
import '../vendor/bettergov-audits/audits.css';

// PhilGEPS contract awards, live from the search index behind
// transparency.bettergov.ph (github.com/bettergovph/transparency-dashboard,
// MIT). Styled with the audits.bettergov.ph classes vendored for /audits.
const HOST = 'https://search2.bettergov.ph/indexes';
// ponytail: the search-only key transparency.bettergov.ph ships in its own
// browser bundle (VITE_MEILISEARCH_API_KEY). It is public by design but not
// documented; if BetterGov rotates it, copy the new one from their site.
const KEY = '307c9f43a066a443cc37d62b45fa47fde2b39f765139dd964ea151daed65f55c';
const SITE = 'https://transparency.bettergov.ph';
// The municipality buys under two names; the second is its Bids and Awards
// Committee, listed separately from 2025.
const LGU = [
  'MUNICIPALITY OF CARIGARA, LEYTE',
  'MUNICIPALITY OF CARIGARA - BIDS AND AWARDS COMMITTEE',
];

type Award = {
  id: string;
  notice_title: string;
  awardee_name: string;
  organization_name: string;
  business_category: string;
  contract_amount: string;
  award_date: string;
};
type Org = {
  organization_name: string;
  count: number;
  total: number;
  start_date: string;
  end_date: string;
};

async function search<T>(index: string, body: object): Promise<T[]> {
  const res = await fetch(`${HOST}/${index}/search`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${index}`);
  return (await res.json()).hits;
}

const list = (names: string[]) => names.map(n => JSON.stringify(n)).join(', ');

// Categorical slots 1-6 of the dataviz palette; the five biggest categories
// get their own colour, the rest share the last.
const COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4'];
const OTHER = { name: 'Everything else', color: '#008300' };

const php = (a: Award) => Number(a.contract_amount) || 0;
const awardeeLink = (name: string) =>
  `${SITE}/awardees/${encodeURIComponent(name)}`;
const orgLink = (name: string) =>
  `${SITE}/organizations/${encodeURIComponent(name)}`;

export default function Procurement() {
  const [awards, setAwards] = useState<Award[] | null>(null);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    // ponytail: one page of 1,000; the municipality has ~770 awards.
    search<Award>('philgeps', {
      q: '',
      filter: `organization_name IN [${list(LGU)}]`,
      sort: ['award_date:desc'],
      limit: 1000,
    })
      .catch(() =>
        // The index may not allow sorting; order it here instead.
        search<Award>('philgeps', {
          q: '',
          filter: `organization_name IN [${list(LGU)}]`,
          limit: 1000,
        })
      )
      .then(rows =>
        setAwards(rows.sort((a, b) => b.award_date.localeCompare(a.award_date)))
      )
      .catch(e => setError(String(e)));
    search<Org>('philgeps_organizations', { q: 'carigara', limit: 50 })
      .then(rows =>
        setOrgs(rows.filter(o => !LGU.includes(o.organization_name)))
      )
      .catch(() => {});
  }, []);

  const d = useMemo(() => {
    if (!awards) return null;
    const total = awards.reduce((s, a) => s + php(a), 0);
    const byCat = Object.entries(
      awards.reduce<Record<string, { n: number; php: number }>>((acc, a) => {
        const c = a.business_category || 'Uncategorized';
        acc[c] ??= { n: 0, php: 0 };
        acc[c].n += 1;
        acc[c].php += php(a);
        return acc;
      }, {})
    )
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.php - a.php);
    const top = byCat.slice(0, COLORS.length).map((c, i) => ({
      ...c,
      color: COLORS[i],
    }));
    const group = (a: Award) =>
      top.find(c => c.name === (a.business_category || 'Uncategorized')) ??
      OTHER;
    // Every year from first to last, so a year with no awards shows as a gap.
    const span = awards.map(a => Number(a.award_date.slice(0, 4)));
    const first = Math.min(...span);
    const years = Array.from(
      { length: Math.max(...span) - first + 1 },
      (_, i) => String(first + i)
    );
    const chart = years.map(y => ({
      year: y,
      ...Object.fromEntries(
        [...top, OTHER].map(c => [
          c.name,
          awards
            .filter(a => a.award_date.startsWith(y) && group(a) === c)
            .reduce((s, a) => s + php(a), 0) / 1e6,
        ])
      ),
    }));
    const suppliers = Object.values(
      awards.reduce<Record<string, { name: string; n: number; php: number }>>(
        (acc, a) => {
          acc[a.awardee_name] ??= { name: a.awardee_name, n: 0, php: 0 };
          acc[a.awardee_name].n += 1;
          acc[a.awardee_name].php += php(a);
          return acc;
        },
        {}
      )
    ).sort((a, b) => b.php - a.php);
    return { total, byCat, top, group, years, chart, suppliers };
  }, [awards]);

  const filtered =
    awards?.filter(
      a =>
        (!cat || d?.group(a).name === cat) &&
        (!query ||
          `${a.notice_title} ${a.awardee_name} ${a.business_category}`
            .toLowerCase()
            .includes(query.toLowerCase()))
    ) ?? [];
  const shown = showAll ? filtered : filtered.slice(0, 100);
  const construction = d?.byCat.find(c => c.name === 'Construction Projects');
  const latest = awards?.[0];

  return (
    <main className="flex-grow">
      <SEO
        title="Procurement"
        description="Every contract the Municipality of Carigara, Leyte has awarded on PhilGEPS since 2011: what it bought, from whom, and for how much."
      />
      <div className="bga">
        <section className="ed-masthead">
          <div className="ed-masthead-inner">
            <div className="ed-masthead-meta">
              <span>
                Republic of the Philippines · Government Procurement System
                (PhilGEPS)
              </span>
              {d && awards && (
                <span>
                  Municipality of Carigara · {fmtInt(awards.length)} awards ·{' '}
                  {d.years[0]}–{d.years.at(-1)}
                </span>
              )}
            </div>
            <h1 className="ed-masthead-title">What Carigara buys</h1>
            <p className="ed-masthead-lede">
              Every contract the <strong>Municipality of Carigara</strong> has
              awarded through PhilGEPS, the government's procurement system:
              roads and buildings, fuel, vehicles, catering and supplies, with
              who won each one and for how much.
            </p>
          </div>
        </section>

        <div className="app-main">
          {error && (
            <div className="card">
              <div className="card-body">
                The procurement data could not be loaded ({error}). See{' '}
                <a href={orgLink(LGU[0])}>transparency.bettergov.ph</a>.
              </div>
            </div>
          )}
          {!awards && !error && (
            <div className="card">
              <div className="card-body">Loading PhilGEPS awards…</div>
            </div>
          )}

          {d && awards && (
            <>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Total awarded</span>
                    <ShoppingCart size={15} color="#0b4fd9" />
                  </div>
                  <div className="kpi-value">{fmtPhpCompact(d.total)}</div>
                  <div className="kpi-sub">
                    <span>
                      {fmtInt(awards.length)} contracts, {d.years[0]}–
                      {d.years.at(-1)}
                    </span>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Construction</span>
                    <HardHat size={15} color="#eb6834" />
                  </div>
                  <div className="kpi-value">
                    {fmtPhpCompact(construction?.php ?? 0)}
                  </div>
                  <div className="kpi-sub">
                    <span>
                      {construction?.n ?? 0} contracts ·{' '}
                      {Math.round(((construction?.php ?? 0) / d.total) * 100)}%
                      of the total
                    </span>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Suppliers</span>
                    <Users size={15} color="#08286e" />
                  </div>
                  <div className="kpi-value">{d.suppliers.length}</div>
                  <div className="kpi-sub">
                    <span>
                      Top: {d.suppliers[0]?.name},{' '}
                      {fmtPhpCompact(d.suppliers[0]?.php)}
                    </span>
                  </div>
                </div>
                {latest && (
                  <div className="kpi-card">
                    <div className="kpi-header">
                      <span>Latest award</span>
                      <FileText size={15} color="#006939" />
                    </div>
                    <div className="kpi-value">
                      {fmtPhpCompact(php(latest))}
                    </div>
                    <div className="kpi-sub">
                      <span>
                        {latest.award_date.slice(0, 10)} · {latest.notice_title}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">
                      Awarded by year and category (₱ millions)
                    </h3>
                    <p className="card-subtitle">
                      By award date. Years with no bar have no awards in
                      PhilGEPS, which may mean they were not posted there.
                    </p>
                  </div>
                </div>
                <div className="card-body" style={{ height: 320 }}>
                  <ResponsiveContainer>
                    <BarChart data={d.chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#dbe3ef" />
                      <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickFormatter={v => fmtInt(v)}
                      />
                      <Tooltip
                        formatter={v => `₱${Number(v).toFixed(1)}M`}
                        contentStyle={{ fontSize: 12 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      {[...d.top, OTHER].map(c => (
                        <Bar
                          key={c.name}
                          dataKey={c.name}
                          stackId="a"
                          fill={c.color}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">Every award</h3>
                    <p className="card-subtitle">
                      Newest first. Click a supplier for everything it has won
                      across government on transparency.bettergov.ph.
                    </p>
                  </div>
                  <div
                    className="pill-group"
                    role="group"
                    aria-label="Category"
                  >
                    <button
                      type="button"
                      className={`pill-btn ${!cat ? 'active' : ''}`}
                      onClick={() => setCat(null)}
                    >
                      All
                    </button>
                    {[...d.top, OTHER].map(c => (
                      <button
                        key={c.name}
                        type="button"
                        className={`pill-btn ${cat === c.name ? 'active' : ''}`}
                        onClick={() => setCat(c.name)}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="toolbar">
                  <div className="search-box">
                    <Search size={14} />
                    <input
                      type="search"
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="Search by item, supplier or barangay…"
                      aria-label="Search awards"
                    />
                  </div>
                  <span className="mono" style={{ fontSize: 12 }}>
                    {fmtInt(filtered.length)} awards ·{' '}
                    {fmtPhpCompact(filtered.reduce((s, a) => s + php(a), 0))}
                  </span>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>What was bought</th>
                        <th>Supplier</th>
                        <th className="num">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map(a => (
                        <tr key={a.id}>
                          <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                            {a.award_date.slice(0, 10)}
                          </td>
                          <td style={{ minWidth: 300 }}>
                            <div className="cell-primary">{a.notice_title}</div>
                            <div className="cell-secondary">
                              <span
                                style={{
                                  display: 'inline-block',
                                  width: 8,
                                  height: 8,
                                  marginRight: 6,
                                  background: d.group(a).color,
                                }}
                                aria-hidden
                              />
                              {a.business_category}
                            </div>
                          </td>
                          <td style={{ minWidth: 180 }}>
                            <a
                              href={awardeeLink(a.awardee_name)}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {a.awardee_name}
                            </a>
                          </td>
                          <td className="num">{fmtPhpExact(php(a))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filtered.length > shown.length && (
                  <div className="card-body" style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setShowAll(true)}
                    >
                      Show all {fmtInt(filtered.length)} awards
                    </button>
                  </div>
                )}
              </div>

              <div className="grid-2">
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Top suppliers</h3>
                  </div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Supplier</th>
                          <th className="num">Awards</th>
                          <th className="num">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.suppliers.slice(0, 15).map(s => (
                          <tr key={s.name}>
                            <td>
                              <a
                                href={awardeeLink(s.name)}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {s.name}
                              </a>
                            </td>
                            <td className="num">{s.n}</td>
                            <td className="num">{fmtPhpCompact(s.php)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="card">
                  <div className="card-header">
                    <div>
                      <h3 className="card-title">Other buyers in Carigara</h3>
                      <p className="card-subtitle">
                        Government offices in Carigara that are not the
                        municipality. Not counted above.
                      </p>
                    </div>
                  </div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Buyer</th>
                          <th className="num">Awards</th>
                          <th className="num">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orgs.map(o => (
                          <tr key={o.organization_name}>
                            <td>
                              <a
                                href={orgLink(o.organization_name)}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {o.organization_name}
                              </a>
                              <div className="cell-secondary">
                                {o.start_date.slice(0, 4)}–
                                {o.end_date.slice(0, 4)}
                              </div>
                            </td>
                            <td className="num">{o.count}</td>
                            <td className="num">{fmtPhpCompact(o.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">About this data</h3>
                </div>
                <div className="card-body" style={{ fontSize: 13 }}>
                  <p>
                    These are contract awards the municipality posted on
                    PhilGEPS, the Philippine Government Electronic Procurement
                    System. Amounts are the awarded contract price, not what was
                    finally paid. Purchases that were never posted on PhilGEPS,
                    such as small-value buys, do not appear.
                  </p>
                  <p>
                    Source:{' '}
                    <a
                      href="https://www.philgeps.gov.ph"
                      target="_blank"
                      rel="noreferrer"
                    >
                      PhilGEPS
                    </a>
                    , via the{' '}
                    <a href={orgLink(LGU[0])} target="_blank" rel="noreferrer">
                      BetterGov.ph Transparency Dashboard
                    </a>
                    , loaded live when you open this page.{' '}
                    <ExternalLink size={12} style={{ verticalAlign: -1 }} />
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
