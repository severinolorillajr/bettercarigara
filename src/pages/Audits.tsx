import { useEffect, useState } from 'react';
import SEO from '../components/SEO';
import { LocalityPage } from '../vendor/bettergov-audits/components/LocalityPage';
import type {
  DirectoryEntry,
  HistoricalLineItems,
  LguDossier,
  OverviewData,
} from '../vendor/bettergov-audits/types';
import { fmtInt, fmtTierLabel } from '../vendor/bettergov-audits/utils/format';
import '../vendor/bettergov-audits/audits.css';

// The LGU page of audits.bettergov.ph (github.com/bettergovph/audits, MIT),
// vendored unchanged in src/vendor/bettergov-audits. Their site reads static
// bundles from its own origin, which send no CORS header; this adapter feeds
// the same page from their public, CORS-open REST API instead.
const API = 'https://audits.bettergov.ph/api/v1';
const SLUG = 'mun-carigara-leyte';

async function get(path: string) {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
}

type Rec = Record<string, number | null>;

// NGAS sub-accounts exist only for 2002-2007, and the API returns them one
// inspected year at a time.
async function historical(slug: string, years: number[]) {
  const out: Record<string, HistoricalLineItems> = {};
  await Promise.all(
    years
      .filter(fy => fy <= 2007)
      .map(async fy => {
        const s = (await get(`/lgus/${slug}?year=${fy}`)).data
          .reconstructed_statement;
        const p: Rec = s.statement_of_financial_position.line_items_2002_2007;
        const f: Rec =
          s.statement_of_financial_performance.line_items_2002_2007;
        const c: Rec = s.statement_of_cash_flows.line_items_2003_2007 ?? {};
        if (!p) return;
        const liab = [p.current_liabilities_php, p.long_term_liabilities_php];
        out[fy] = {
          cash: p.cash_php,
          receivables: p.receivables_php,
          inventories: p.inventories_php,
          totalCurrentAssets: p.total_current_assets_php,
          investments: p.investments_php,
          ppe: p.ppe_php,
          otherAssets: p.other_assets_php,
          currentLiab: p.current_liabilities_php,
          ltLiab: p.long_term_liabilities_php,
          totalLiabExclDef: liab.every(v => v == null)
            ? null
            : liab.reduce<number>((a, v) => a + (v ?? 0), 0),
          deferredCredits: p.deferred_credits_php,
          ira: f.ira_php,
          propertyTax: f.property_tax_php,
          otherLocalTaxes: f.other_local_taxes_php,
          serviceBusinessIncome: f.service_business_income_php,
          personalServices: f.personal_services_php,
          mooe: f.mooe_php,
          finExpenses: f.financial_expenses_php,
          subsidiesFrom: f.subsidies_from_php,
          subsidiesTo: f.subsidies_to_php,
          cashOp: c.cash_operating_net_php ?? null,
          cashInv: c.cash_investing_net_php ?? null,
          cashFin: c.cash_financing_net_php ?? null,
        };
      })
  );
  return out;
}

// One fetch per LGU, shared by the masthead and the page.
const dossiers = new Map<string, Promise<LguDossier | null>>();
function loadLguDossier(slug: string) {
  if (!dossiers.has(slug)) {
    dossiers.set(
      slug,
      get(`/lgus/${slug}`)
        .then(async ({ data: d }) => ({
          meta: d.profile,
          financials: d.timeline_financials,
          barangays: d.barangay_aggregates,
          opinions: d.audit_opinions,
          historicalItems: await historical(
            slug,
            d.timeline_financials.map((f: { fy: number }) => f.fy)
          ),
        }))
        .catch(() => null)
    );
  }
  return dossiers.get(slug)!;
}

type ApiLgu = Record<string, string | number | null>;

// The directory only feeds the "compare peer LGU" search; the API serves it
// 200 rows at a time.
async function loadDirectory(): Promise<DirectoryEntry[]> {
  const first = await get('/lgus?limit=200');
  const pages = await Promise.all(
    Array.from({ length: Math.ceil(first.meta.total / 200) - 1 }, (_, i) =>
      get(`/lgus?limit=200&offset=${(i + 1) * 200}`)
    )
  );
  return [first, ...pages]
    .flatMap(p => p.data as ApiLgu[])
    .map((r, i) => ({
      lguId: i,
      slug: String(r.slug),
      type: r.type as DirectoryEntry['type'],
      name: String(r.name ?? ''),
      province: String(r.province ?? ''),
      region: String(r.region ?? ''),
      psgc: r.psgc_code as string | null,
      incomeClass: r.income_class as string | null,
      cityClass: r.city_class as string | null,
      islandGroup: r.island_group as string | null,
      pop: r.population_ref as number | null,
      latestYear: Number(r.latest_year),
      latestAssets: r.latest_assets_php as number | null,
      latestLiabilities: r.latest_liabilities_php as number | null,
      latestEquity: r.latest_equity_php as number | null,
      latestRevenue: r.latest_revenue_php as number | null,
      latestExpenses: r.latest_expenses_php as number | null,
      latestSurplus: r.latest_surplus_php as number | null,
      latestOpinion: r.latest_opinion as DirectoryEntry['latestOpinion'],
      yearsCount: Number(r.years_reported ?? 1),
      assetsCagr: r.assets_cagr_pct as number | null,
      latestFindingsCount: Number(r.latest_findings_count ?? 0),
    }));
}

export default function Audits() {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [dossier, setDossier] = useState<LguDossier | null>(null);
  const [directory, setDirectory] = useState<DirectoryEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    get('/overview')
      .then(r => setOverview(r.data ?? r))
      .catch(e => setError(String(e)));
    loadLguDossier(SLUG).then(setDossier);
    // Only the compare search needs it, so it loads after the page.
    loadDirectory()
      .then(setDirectory)
      .catch(() => {});
  }, []);

  const meta = dossier?.meta;
  const latest = dossier?.opinions.at(-1)?.opinion;

  return (
    <main className="flex-grow">
      <SEO
        title="Audits"
        description="What the Commission on Audit found in Carigara's books: audit opinions and findings since 2017, and the municipality's finances since 2002."
      />
      <div className="bga">
        <section className="ed-masthead" data-entity-hero="lgu">
          <div className="ed-masthead-inner">
            <div className="ed-masthead-meta">
              <span>
                Republic of the Philippines · Commission on Audit Archive
              </span>
              {meta && dossier && (
                <span>
                  {[
                    fmtTierLabel(meta.type),
                    meta.province,
                    meta.region,
                    meta.psgc && `PSGC ${meta.psgc}`,
                    `${dossier.financials.length} Fiscal Years`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              )}
            </div>
            <h1 className="ed-masthead-title">Carigara</h1>
            <p className="ed-masthead-lede">
              Longitudinal balance sheets, income &amp; expenses, cash flows,
              barangay aggregates, and COA audit oversight for{' '}
              <strong>Carigara</strong>, Leyte (R08)
              {meta?.pop2024 ? ` · 2024 Pop. ${fmtInt(meta.pop2024)}` : ''}
              {latest ? ` · Latest Opinion: ${latest}` : ''}.
            </p>
          </div>
        </section>

        <div className="app-main">
          {error && (
            <div className="card">
              <div className="card-body">
                The audit data could not be loaded ({error}). See{' '}
                <a href={`https://audits.bettergov.ph/lgu/${SLUG}`}>
                  audits.bettergov.ph
                </a>
                .
              </div>
            </div>
          )}
          {overview && (
            <LocalityPage
              slug={SLUG}
              overview={overview}
              directory={directory}
              loadLguDossier={loadLguDossier}
              onBack={() => window.history.back()}
            />
          )}
          <p className="card-subtitle" style={{ marginTop: 24 }}>
            Data and page design:{' '}
            <a
              href="https://audits.bettergov.ph"
              target="_blank"
              rel="noreferrer"
            >
              audits.bettergov.ph
            </a>{' '}
            (
            <a
              href="https://github.com/bettergovph/audits"
              target="_blank"
              rel="noreferrer"
            >
              MIT
            </a>
            ), from the public-domain Annual Financial Reports of the Commission
            on Audit, loaded live when you open this page.
          </p>
        </div>
      </div>
    </main>
  );
}
