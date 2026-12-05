import { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink, FileSearch } from 'lucide-react';
import SEO from '../components/SEO';
import { ColumnChart, Legend, StatTile } from '../components/budget/Charts';
import { compact } from '../lib/utils';
import { SectionHeading } from './Budget';

// Every figure here comes live from the BetterGov.ph Public Audits API
// (github.com/bettergovph/audits, MIT), built from the COA Annual Financial
// Reports on Local Governments. Rules kept from the budget page: a dash means
// "not reported", never zero, and the API's disclaimer is printed as it comes.
const SLUG = 'mun-carigara-leyte';
const API = `https://audits.bettergov.ph/api/v1/lgus/${SLUG}`;
const SITE = `https://audits.bettergov.ph/lgu/${SLUG}`;
const PDF = 'https://audits-assets.bettergov.ph/pdfs/lgu';
const REVENUE = '#2a78d6';

type Finding = { cat: string; text: string; amt: number | null; pg: number };
type Opinion = {
  fy: number;
  opinion: string;
  sourceFile: string;
  sourcePage: number;
  findings: Finding[];
};
type Year = {
  fy: number;
  assets: number | null;
  liabilities: number | null;
  revenue: number | null;
  expenses: number | null;
  surplus: number | null;
  std: string;
};
type Data = {
  meta: { disclaimer: string };
  data: {
    profile: { incomeClass: string };
    per_capita_metrics: {
      debt_to_assets_pct: number;
      peer_benchmark: { count: number; medianDebtRatio: number };
    };
    timeline_financials: Year[];
    barangay_aggregates: { fy: number; totalBrgys: number; withFs: number }[];
    audit_opinions: Opinion[];
    audit_findings_summary: { total_findings: number };
  };
};

const peso = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  maximumFractionDigits: 0,
});
const amount = (php: number | null) => (php == null ? '—' : peso.format(php));
const pdf = (file: string, page: number) => `${PDF}/${file}#page=${page}`;

export default function Audits() {
  const [res, setRes] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(API)
      .then(r => (r.ok ? r.json() : Promise.reject(`${r.status} ${API}`)))
      .then(setRes)
      .catch(e => setError(String(e)));
  }, []);

  const d = res?.data;
  const opinions = [...(d?.audit_opinions ?? [])].sort((a, b) => b.fy - a.fy);
  const latest = opinions[0];
  const years = d?.timeline_financials ?? [];
  const last = years.at(-1);
  const brgy = d?.barangay_aggregates.at(-1);
  // The issue COA raised in the most years, counted once per year.
  const repeat = [...new Set(opinions.flatMap(o => o.findings.map(f => f.cat)))]
    .map(cat => ({
      cat,
      years: opinions.filter(o => o.findings.some(f => f.cat === cat)).length,
    }))
    .sort((a, b) => b.years - a.years)[0];

  return (
    <main className="flex-grow">
      <SEO
        title="Audits"
        description="What the Commission on Audit found in Carigara's books: audit opinions and findings since 2017, and the municipality's finances since 2002."
      />

      <section className="bg-gradient-to-br from-primary-700 to-primary-900 text-white">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <FileSearch className="mb-4 h-10 w-10 text-primary-200" />
          <h1 className="text-3xl font-extrabold md:text-5xl">
            Carigara's audits
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">
            Every year the Commission on Audit (COA) checks the municipality's
            financial statements. Here is what it concluded, what it found, and
            how Carigara's finances have grown since 2002.
          </p>
        </div>
      </section>

      {error && (
        <section className="container mx-auto px-4 py-12">
          <p className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
            The audit data could not be loaded ({error}). Try again later, or
            see{' '}
            <a href={SITE} className="font-semibold underline">
              audits.bettergov.ph
            </a>
            .
          </p>
        </section>
      )}

      {!res && !error && (
        <p className="container mx-auto px-4 py-12 text-gray-500">
          Loading audit data…
        </p>
      )}

      {d && latest && last && (
        <>
          <section className="container mx-auto px-4 pt-12">
            <SectionHeading eyebrow="At a glance" title="The numbers" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile
                label={`COA opinion, ${latest.fy}`}
                value={latest.opinion}
                note={`${opinions.filter(o => o.opinion === latest.opinion).length} of ${opinions.length} audited years`}
              />
              <StatTile
                label="Audit findings"
                value={String(d.audit_findings_summary.total_findings)}
                note={`${opinions.at(-1)?.fy}–${latest.fy}`}
              />
              <StatTile
                label={`Revenue, ${last.fy}`}
                value={
                  last.revenue == null ? '—' : compact.format(last.revenue)
                }
                note={`Assets ${last.assets == null ? '—' : compact.format(last.assets)}`}
              />
              <StatTile
                label="Debt to assets"
                value={`${d.per_capita_metrics.debt_to_assets_pct}%`}
                note={`Median of ${d.per_capita_metrics.peer_benchmark.count} ${d.profile.incomeClass}-class towns: ${d.per_capita_metrics.peer_benchmark.medianDebtRatio}%`}
              />
            </div>
          </section>

          <section className="container mx-auto px-4 py-12">
            <SectionHeading
              eyebrow={`COA, ${opinions.at(-1)?.fy}–${latest.fy}`}
              title="Audit opinions and findings"
            />
            <p className="mb-6 max-w-3xl text-gray-700">
              An <strong>unmodified</strong> (clean) opinion means the
              statements are fairly presented. A <strong>qualified</strong>{' '}
              opinion means they are, except for the specific problems listed
              below. Years missing here have no published opinion in the data.
              {repeat &&
                ` COA raised ${repeat.cat} issues in ${repeat.years} of ${opinions.length} years.`}
            </p>
            <div className="space-y-4">
              {opinions.map(o => (
                <details
                  key={o.fy}
                  open={o === latest}
                  className="rounded-xl border border-gray-100 bg-white shadow-sm"
                >
                  <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
                    <span className="font-semibold text-gray-900">{o.fy}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        o.opinion === 'Unmodified'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {o.opinion}
                    </span>
                    <span className="text-sm text-gray-500">
                      {o.findings.length}{' '}
                      {o.findings.length === 1 ? 'finding' : 'findings'}
                    </span>
                  </summary>
                  <ul className="divide-y divide-gray-100 border-t border-gray-100">
                    {o.findings.map(f => (
                      <li key={f.text} className="px-4 py-3 text-sm">
                        <div className="mb-1 flex flex-wrap gap-x-3 text-xs text-gray-500">
                          <span className="font-semibold text-gray-700">
                            {f.cat}
                          </span>
                          <span className="tabular-nums">{amount(f.amt)}</span>
                          <a
                            href={pdf(o.sourceFile, f.pg)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary-600 hover:text-primary-700"
                          >
                            COA report, p. {f.pg}
                          </a>
                        </div>
                        <p className="text-gray-700">{f.text}</p>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </section>

          <section className="bg-gray-50">
            <div className="container mx-auto px-4 py-12">
              <SectionHeading
                eyebrow={`${years[0]?.fy}–${last.fy}`}
                title="Carigara's finances over time"
              />
              <p className="mb-6 max-w-3xl text-gray-700">
                From the financial statements the municipality filed with COA.
                Revenue counts national transfers such as the IRA/NTA from 2015.
                The accounting standard changed in 2015 and again in 2020, so
                compare years across those breaks with care.
              </p>
              <div className="mb-6 space-y-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                <h3 className="font-semibold text-gray-900">
                  Revenue, by year
                </h3>
                <Legend items={[{ name: 'Revenue', color: REVENUE }]} />
                <ColumnChart
                  columns={years.map(y => ({
                    label: `'${String(y.fy).slice(2)}`,
                    parts: [
                      {
                        name: `Revenue ${y.fy}`,
                        value: y.revenue ?? 0,
                        color: REVENUE,
                      },
                    ],
                  }))}
                />
                <p className="text-xs text-gray-500">
                  A dash means that year's figure was not reported. Every figure
                  is in the table below.
                </p>
              </div>
              <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Year</th>
                      <th className="px-4 py-3 text-right">Revenue</th>
                      <th className="px-4 py-3 text-right">Expenses</th>
                      <th className="px-4 py-3 text-right">Surplus</th>
                      <th className="px-4 py-3 text-right">Assets</th>
                      <th className="px-4 py-3 text-right">Liabilities</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 tabular-nums">
                    {[...years].reverse().map(y => (
                      <tr key={y.fy}>
                        <td className="px-4 py-2">
                          {y.fy}{' '}
                          <span className="text-xs text-gray-400">{y.std}</span>
                        </td>
                        <td className="px-4 py-2 text-right">
                          {amount(y.revenue)}
                        </td>
                        <td className="px-4 py-2 text-right">
                          {amount(y.expenses)}
                        </td>
                        <td className="px-4 py-2 text-right">
                          {amount(y.surplus)}
                        </td>
                        <td className="px-4 py-2 text-right">
                          {amount(y.assets)}
                        </td>
                        <td className="px-4 py-2 text-right">
                          {amount(y.liabilities)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {brgy && (
                <p className="mt-6 max-w-3xl text-sm text-gray-700">
                  Barangays: {brgy.withFs} of Carigara's {brgy.totalBrgys}{' '}
                  barangays had financial statements in COA's {brgy.fy} report.
                </p>
              )}
              <a
                href={SITE}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-1 font-semibold text-primary-600 hover:text-primary-700"
              >
                The full record on audits.bettergov.ph
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </section>

          <section>
            <div className="container mx-auto px-4 py-12">
              <SectionHeading
                eyebrow="About the data"
                title="Read this first"
              />
              <div className="flex gap-4 rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
                <AlertTriangle className="h-6 w-6 shrink-0 text-amber-500" />
                <div className="space-y-3 text-sm">
                  <p>
                    Findings are summarized from COA's Annual Financial Report
                    on Local Governments (Volume II); the full audit report of
                    each year has more. A qualified opinion is not a finding of
                    fraud: it means COA could not confirm certain balances. Most
                    years were reported in thousands of pesos, so amounts are
                    rounded.
                  </p>
                  <p>{res.meta.disclaimer}</p>
                  <p>
                    Source: the{' '}
                    <a
                      href="https://github.com/bettergovph/audits"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline"
                    >
                      BetterGov.ph Public Audits API
                    </a>
                    , loaded live when you open this page, from the{' '}
                    <a
                      href="https://www.coa.gov.ph/reports/annual-financial-reports/"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline"
                    >
                      COA Annual Financial Reports
                    </a>
                    .
                  </p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
