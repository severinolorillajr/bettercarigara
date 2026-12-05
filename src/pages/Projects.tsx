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
  Building2,
  CheckCircle2,
  ExternalLink,
  HardHat,
  Search,
  Waves,
} from 'lucide-react';
import SEO from '../components/SEO';
import {
  fmtInt,
  fmtPhpCompact,
  fmtPhpExact,
} from '../vendor/bettergov-audits/utils/format';
import '../vendor/bettergov-audits/audits.css';

// DPWH infrastructure projects in Carigara, live from BetterGov's cache of the
// DPWH Transparency Portal (github.com/bettergovph/api.dpwh). Styled with the
// audits.bettergov.ph classes already vendored for the audits page.
const API = 'https://api.dpwh.bettergov.ph/projects?search=carigara&limit=500';
const PROJECT = 'https://transparency.bettergov.ph/dpwh/projects/';

// ponytail: the API has no town filter, so a project counts as in Carigara
// when its description names Carigara as a place (", CARIGARA, LEYTE" or
// "BRGY. X, CARIGARA"), not inside a road name like Palo-Carigara-Ormoc Road.
// The matches' coordinates all fall in the town; switch to a boundary check
// if the API ever offers one.
const IN_TOWN = /(^|,)\s*CARIGARA\s*(,|$)/i;

type Project = {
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

// Categorical slots 1-6 of the dataviz palette, as on the budget page.
const CATEGORIES = [
  { name: 'Roads', color: '#2a78d6', match: /road/i },
  { name: 'Flood control', color: '#eb6834', match: /flood/i },
  { name: 'Buildings', color: '#1baf7a', match: /building/i },
  { name: 'Water', color: '#eda100', match: /water/i },
  { name: 'Bridges', color: '#e87ba4', match: /bridge/i },
  { name: 'Other', color: '#008300', match: /./ },
];
const categoryOf = (p: Project) =>
  CATEGORIES.find(c => c.match.test(p.category))!;

const statusClass = (s: string) =>
  s === 'Completed'
    ? 'badge op-unmodified'
    : s === 'On-Going'
      ? 'badge op-qualified'
      : 'badge op-notaudited';

// "LANOY CONSTRUCTION (35289)" -> "LANOY CONSTRUCTION"
const contractorName = (c: string | null) =>
  c ? c.replace(/\s*\(\d+\)\s*$/, '') : 'Not yet awarded';

function ProjectTable({ rows }: { rows: Project[] }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Year</th>
            <th>Project</th>
            <th>Contractor</th>
            <th className="num">Contract cost</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(p => (
            <tr key={p.contractId}>
              <td className="mono">{p.infraYear}</td>
              <td style={{ minWidth: 320 }}>
                <a
                  href={PROJECT + p.contractId}
                  target="_blank"
                  rel="noreferrer"
                  className="cell-primary"
                >
                  {p.description}
                </a>
                <div className="cell-secondary">
                  <span
                    style={{
                      display: 'inline-block',
                      width: 8,
                      height: 8,
                      marginRight: 6,
                      background: categoryOf(p).color,
                    }}
                    aria-hidden
                  />
                  {categoryOf(p).name} ·{' '}
                  <span className="mono">{p.contractId}</span>
                  {p.latitude && p.longitude && (
                    <>
                      {' · '}
                      <a
                        href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Map
                      </a>
                    </>
                  )}
                </div>
              </td>
              <td style={{ minWidth: 180 }}>{contractorName(p.contractor)}</td>
              <td className="num">
                {p.budget > 0 ? fmtPhpExact(p.budget) : '—'}
              </td>
              <td>
                <span className={statusClass(p.status)}>{p.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Projects() {
  const [all, setAll] = useState<Project[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch(API)
      .then(r => (r.ok ? r.json() : Promise.reject(`${r.status}`)))
      .then(r => setAll(r.data.data))
      .catch(e => setError(String(e)));
  }, []);

  const d = useMemo(() => {
    if (!all) return null;
    const byYear = (a: Project, b: Project) =>
      b.infraYear.localeCompare(a.infraYear) || b.budget - a.budget;
    const town = all.filter(p => IN_TOWN.test(p.description)).sort(byYear);
    const through = all.filter(p => !town.includes(p)).sort(byYear);
    const total = town.reduce((s, p) => s + p.budget, 0);
    const years = [...new Set(town.map(p => p.infraYear))].sort();
    const chart = years.map(y => ({
      year: y,
      ...Object.fromEntries(
        CATEGORIES.map(c => [
          c.name,
          town
            .filter(p => p.infraYear === y && categoryOf(p) === c)
            .reduce((s, p) => s + p.budget, 0) / 1e6,
        ])
      ),
    }));
    const counts = CATEGORIES.map(c => ({
      ...c,
      rows: town.filter(p => categoryOf(p) === c),
    })).filter(c => c.rows.length > 0);
    const contractors = Object.values(
      town
        .filter(p => p.contractor)
        .reduce<Record<string, { name: string; n: number; php: number }>>(
          (acc, p) => {
            const name = contractorName(p.contractor);
            acc[name] ??= { name, n: 0, php: 0 };
            acc[name].n += 1;
            acc[name].php += p.budget;
            return acc;
          },
          {}
        )
    ).sort((a, b) => b.php - a.php);
    return { town, through, total, years, chart, counts, contractors };
  }, [all]);

  const shown =
    d?.town.filter(
      p =>
        (!cat || categoryOf(p).name === cat) &&
        (!query ||
          `${p.description} ${p.contractor} ${p.contractId}`
            .toLowerCase()
            .includes(query.toLowerCase()))
    ) ?? [];
  const flood = d?.counts.find(c => c.name === 'Flood control');
  const done = d?.town.filter(p => p.status === 'Completed').length ?? 0;

  return (
    <main className="flex-grow">
      <SEO
        title="DPWH Projects"
        description="Every DPWH infrastructure project in Carigara, Leyte: roads, buildings, flood control and bridges, with contract costs, contractors and status."
      />
      <div className="bga">
        <section className="ed-masthead">
          <div className="ed-masthead-inner">
            <div className="ed-masthead-meta">
              <span>
                Republic of the Philippines · Department of Public Works and
                Highways
              </span>
              {d && (
                <span>
                  Leyte 2nd DEO · {d.town.length} contracts · {d.years[0]}–
                  {d.years.at(-1)}
                </span>
              )}
            </div>
            <h1 className="ed-masthead-title">Public works in Carigara</h1>
            <p className="ed-masthead-lede">
              Roads, buildings, flood control and bridges that the Department of
              Public Works and Highways has contracted inside{' '}
              <strong>Carigara</strong>, Leyte, with what each cost, who built
              it, and where it stands.
            </p>
          </div>
        </section>

        <div className="app-main">
          {error && (
            <div className="card">
              <div className="card-body">
                The DPWH data could not be loaded ({error}). Try again later.
              </div>
            </div>
          )}
          {!all && !error && (
            <div className="card">
              <div className="card-body">Loading DPWH projects…</div>
            </div>
          )}

          {d && (
            <>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Total contract cost</span>
                    <HardHat size={15} color="#0b4fd9" />
                  </div>
                  <div className="kpi-value">{fmtPhpCompact(d.total)}</div>
                  <div className="kpi-sub">
                    <span>
                      {d.town.length} contracts, {d.years[0]}–{d.years.at(-1)}
                    </span>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Flood control</span>
                    <Waves size={15} color="#eb6834" />
                  </div>
                  <div className="kpi-value">
                    {fmtPhpCompact(
                      flood?.rows.reduce((s, p) => s + p.budget, 0) ?? 0
                    )}
                  </div>
                  <div className="kpi-sub">
                    <span>{flood?.rows.length ?? 0} contracts</span>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Completed</span>
                    <CheckCircle2 size={15} color="#006939" />
                  </div>
                  <div className="kpi-value">
                    {done}/{d.town.length}
                  </div>
                  <div className="kpi-sub">
                    <span>
                      {d.town.length - done} on-going, not started or for
                      procurement
                    </span>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Largest contractor</span>
                    <Building2 size={15} color="#08286e" />
                  </div>
                  <div className="kpi-value" style={{ fontSize: 22 }}>
                    {d.contractors[0]?.name}
                  </div>
                  <div className="kpi-sub">
                    <span>
                      {fmtPhpCompact(d.contractors[0]?.php)} across{' '}
                      {d.contractors[0]?.n} contracts
                    </span>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">
                      Contract cost by year and type (₱ millions)
                    </h3>
                    <p className="card-subtitle">
                      By the year DPWH funded each project. Every project is in
                      the table below.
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
                      {d.counts.map(c => (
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
                    <h3 className="card-title">
                      All {d.town.length} projects in Carigara
                    </h3>
                    <p className="card-subtitle">
                      Click a project for its documents, photos and bidders on
                      transparency.bettergov.ph.
                    </p>
                  </div>
                  <div className="pill-group" role="group" aria-label="Type">
                    <button
                      type="button"
                      className={`pill-btn ${!cat ? 'active' : ''}`}
                      onClick={() => setCat(null)}
                    >
                      All ({d.town.length})
                    </button>
                    {d.counts.map(c => (
                      <button
                        key={c.name}
                        type="button"
                        className={`pill-btn ${cat === c.name ? 'active' : ''}`}
                        onClick={() => setCat(c.name)}
                      >
                        {c.name} ({c.rows.length})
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
                      placeholder="Search by barangay, contractor or contract ID…"
                      aria-label="Search projects"
                    />
                  </div>
                  <span className="mono" style={{ fontSize: 12 }}>
                    {shown.length} shown ·{' '}
                    {fmtPhpCompact(shown.reduce((s, p) => s + p.budget, 0))}
                  </span>
                </div>
                <ProjectTable rows={shown} />
              </div>

              <div className="grid-2">
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Contractors</h3>
                  </div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Contractor</th>
                          <th className="num">Contracts</th>
                          <th className="num">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.contractors.map(c => (
                          <tr key={c.name}>
                            <td>{c.name}</td>
                            <td className="num">{c.n}</td>
                            <td className="num">{fmtPhpCompact(c.php)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">About this data</h3>
                  </div>
                  <div className="card-body" style={{ fontSize: 13 }}>
                    <p>
                      Amounts are contract costs (the budget DPWH lists for each
                      contract), not what has been paid; the portal does not
                      report payments.
                    </p>
                    <p>
                      A project is counted when DPWH's description names
                      Carigara as its location. Projects on roads that only
                      carry Carigara in their name, such as the Palo–Carigara–
                      Ormoc Road, are listed separately below; most of them lie
                      in other towns.
                    </p>
                    <p>
                      Source: the{' '}
                      <a
                        href="https://civic.transparency.dpwh.gov.ph"
                        target="_blank"
                        rel="noreferrer"
                      >
                        DPWH Transparency Portal
                      </a>
                      , via{' '}
                      <a
                        href="https://github.com/bettergovph/api.dpwh"
                        target="_blank"
                        rel="noreferrer"
                      >
                        BetterGov.ph's DPWH API
                      </a>
                      , loaded live when you open this page.
                    </p>
                    <a
                      href="https://transparency.bettergov.ph/dpwh"
                      target="_blank"
                      rel="noreferrer"
                    >
                      All DPWH projects on transparency.bettergov.ph{' '}
                      <ExternalLink size={12} style={{ verticalAlign: -1 }} />
                    </a>
                  </div>
                </div>
              </div>

              {d.through.length > 0 && (
                <details className="card">
                  <summary
                    className="card-header"
                    style={{ cursor: 'pointer' }}
                  >
                    <h3 className="card-title">
                      Also {d.through.length} projects that mention Carigara but
                      lie mostly elsewhere (
                      {fmtPhpCompact(
                        d.through.reduce((s, p) => s + p.budget, 0)
                      )}
                      , not counted above)
                    </h3>
                  </summary>
                  <ProjectTable rows={d.through} />
                </details>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
