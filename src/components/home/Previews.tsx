import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ClipboardCheck,
  HardHat,
  MapPinned,
  Ruler,
  ShoppingCart,
  Vote,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { ColumnChart } from '../budget/Charts';
import { cn, compact } from '../../lib/utils';
import {
  COLORS,
  LEVELS,
  PLACES,
  type HazardKey,
  type PlaceType,
} from '../../lib/hazards';
import { BARANGAYS } from '../../lib/zonal';
import {
  BUDGET_CATEGORIES,
  GAA_YEARS,
  IN_TOWN,
  PROJECT_CATEGORIES,
  THROUGH_ROAD,
  awardPhp,
  categorize,
  categoryOf,
  funded,
  loadAuditSummary,
  loadAwards,
  loadContests,
  loadGaa,
  loadProjects,
  titleCase,
  winners,
  type BudgetCategory,
} from '../../lib/live';

const int = new Intl.NumberFormat('en-PH');
const millions = (v: number) => `₱${int.format(Math.round(v))}M`;

// Loads when the card comes near the screen, so the home page doesn't fetch
// all five pages' data up front.
function useLive<T>(load: () => Promise<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        load().then(
          data => setState({ data }),
          e => setState({ error: String(e) })
        );
      },
      { rootMargin: '300px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [load]);
  return { ref, ...state };
}

function Peek({
  peekRef,
  error,
  icon: Icon,
  eyebrow,
  title,
  to,
  cta,
  className,
  children,
}: {
  // Only for cards that load live data.
  peekRef?: React.RefObject<HTMLDivElement | null>;
  error?: string;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  to: string;
  cta: string;
  className?: string;
  children: React.ReactNode | false | undefined;
}) {
  return (
    <div
      ref={peekRef}
      className={cn(
        'group flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-lg',
        className
      )}
    >
      <div className="mb-4 flex items-start gap-3">
        <div className="rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 p-2.5 text-white shadow-md shadow-primary-500/30 transition-transform group-hover:scale-110 group-hover:-rotate-3">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">
            {eyebrow}
          </p>
          <h3 className="text-lg font-bold leading-snug text-gray-900">
            {title}
          </h3>
        </div>
      </div>
      <div className="flex-1">
        {error ? (
          <p className="text-sm text-gray-500">
            Couldn't load this right now. The full page has the details.
          </p>
        ) : (
          children || (
            <div className="space-y-3" aria-label="Loading">
              <div className="h-8 w-1/2 animate-pulse rounded bg-gray-100" />
              <div className="h-40 animate-pulse rounded bg-gray-100" />
            </div>
          )
        )}
      </div>
      <Link
        to={to}
        className="mt-5 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-primary-600 hover:text-primary-700"
      >
        {cta}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  );
}

function Headline({ value, note }: { value: string; note: string }) {
  return (
    <div className="mb-4">
      <p className="text-3xl font-extrabold tracking-tight text-gray-900">
        {value}
      </p>
      <p className="text-sm text-gray-500">{note}</p>
    </div>
  );
}

function Chip({
  active,
  color,
  onClick,
  children,
}: {
  active: boolean;
  color?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition',
        active
          ? 'border-primary-600 bg-primary-600 text-white'
          : 'border-gray-200 bg-white text-gray-700 hover:border-primary-300 hover:bg-primary-50'
      )}
    >
      {color && (
        <span
          className="h-2.5 w-2.5 rounded-sm ring-1 ring-white/60"
          style={{ backgroundColor: color }}
          aria-hidden
        />
      )}
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------- Budget */

function BudgetPeek() {
  const live = useLive(loadGaa);
  const [cat, setCat] = useState<BudgetCategory['key'] | null>(null);
  const rows =
    live.data?.filter(r => funded(r).length && !THROUGH_ROAD.test(r.name)) ??
    [];
  const inCat = (key: string) =>
    rows.filter(r => categorize(r.name).key === key);
  const sum = (list: typeof rows, y: string) =>
    list.reduce((s, r) => s + (r.years[y]?.amount ?? 0), 0);
  const cats = BUDGET_CATEGORIES.filter(
    c => inCat(c.key).length && (!cat || c.key === cat)
  );
  const shown = cat ? inCat(cat) : rows;
  const peak = GAA_YEARS.map(y => ({ y, php: sum(shown, y) })).sort(
    (a, b) => b.php - a.php
  )[0];

  return (
    <Peek
      peekRef={live.ref}
      error={live.error}
      icon={Wallet}
      eyebrow="Budget"
      title="What the national budget gave Carigara"
      to="/budget"
      cta="Explore the budget"
      className="lg:col-span-2"
    >
      {live.data && (
        <>
          <Headline
            value={compact.format(peak.php)}
            note={`biggest year, ${peak.y}${
              cat
                ? `, for ${BUDGET_CATEGORIES.find(c => c.key === cat)!.name.toLowerCase()}`
                : ''
            } · ${shown.length} budget lines that name Carigara, 2020–2026`}
          />
          <ColumnChart
            height={150}
            columns={GAA_YEARS.map(y => ({
              label: y,
              parts: cats.map(c => ({
                name: c.name,
                color: c.color,
                value: sum(inCat(c.key), y),
              })),
            }))}
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Chip active={!cat} onClick={() => setCat(null)}>
              Everything
            </Chip>
            {BUDGET_CATEGORIES.filter(c => inCat(c.key).length).map(c => (
              <Chip
                key={c.key}
                color={c.color}
                active={cat === c.key}
                onClick={() => setCat(cat === c.key ? null : c.key)}
              >
                {c.name}
              </Chip>
            ))}
          </div>
        </>
      )}
    </Peek>
  );
}

/* ------------------------------------------------------------- Officials */

function OfficialsPeek() {
  const live = useLive(loadContests);
  const years = [...new Set(live.data?.map(c => c.year))]
    .sort((a, b) => b - a)
    .slice(0, 3);
  const [picked, setPicked] = useState<number | null>(null);
  const year = picked ?? years[0];
  const get = (p: string) =>
    winners(live.data?.find(c => c.year === year && c.position === p));
  const mayor = get('MAYOR')[0];
  const vice = get('VICE MAYOR')[0];
  const council = get('COUNCILOR');
  const initials = (n: string) =>
    titleCase(n)
      .split(' ')
      .filter(w => /^\p{Lu}/u.test(w))
      .map(w => w[0])
      .slice(0, 2)
      .join('');

  return (
    <Peek
      peekRef={live.ref}
      error={live.error}
      icon={Vote}
      eyebrow="Officials"
      title="Who Carigara elected"
      to="/officials"
      cta="See every election since 2001"
    >
      {live.data && (
        <>
          <div className="mb-4 flex gap-2">
            {years.map(y => (
              <Chip key={y} active={y === year} onClick={() => setPicked(y)}>
                {y}
              </Chip>
            ))}
          </div>
          <div className="space-y-3">
            {[
              { role: 'Mayor', c: mayor },
              { role: 'Vice Mayor', c: vice },
            ].map(
              ({ role, c }) =>
                c && (
                  <div key={role} className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-100 font-bold text-primary-700">
                      {initials(c.display_name)}
                    </span>
                    <div>
                      <p className="text-xs text-gray-500">{role}</p>
                      <p className="font-semibold text-gray-900">
                        {titleCase(c.display_name)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {c.party}
                        {c.votes != null && ` · ${int.format(c.votes)} votes`}
                      </p>
                    </div>
                  </div>
                )
            )}
          </div>
          <p className="mt-4 mb-2 text-xs font-medium text-gray-500">
            Sangguniang Bayan
          </p>
          <div className="flex flex-wrap gap-1.5">
            {council.map(c => (
              <span
                key={c.person_id}
                title={`${c.party}${c.votes != null ? ` · ${int.format(c.votes)} votes` : ''}`}
                className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700 transition hover:bg-primary-100 hover:text-primary-800"
              >
                {titleCase(c.display_name)}
              </span>
            ))}
          </div>
        </>
      )}
    </Peek>
  );
}

/* ---------------------------------------------------------------- Audits */

const OPINION_STYLE: Record<string, string> = {
  Unmodified: 'bg-emerald-100 text-emerald-800',
  Qualified: 'bg-amber-100 text-amber-800',
  Adverse: 'bg-red-100 text-red-800',
  Disclaimer: 'bg-red-100 text-red-800',
};

function AuditsPeek() {
  const live = useLive(loadAuditSummary);
  const years =
    live.data?.years.filter(y => (y.revenue ?? 0) > 0 && y.fy >= 2011) ?? [];
  const [fy, setFy] = useState<number | null>(null);
  const sel = years.find(y => y.fy === fy) ?? years.at(-1);
  const opinion = live.data?.opinions.find(o => o.fy === sel?.fy)?.opinion;
  const chart = years.map(y => ({
    fy: String(y.fy).slice(2),
    Income: (y.revenue ?? 0) / 1e6,
    Spending: (y.expenses ?? 0) / 1e6,
  }));

  return (
    <Peek
      peekRef={live.ref}
      error={live.error}
      icon={ClipboardCheck}
      eyebrow="Audits"
      title="What COA found in the town's books"
      to="/audits"
      cta="Read the audit reports"
    >
      {sel && (
        <>
          <div className="mb-3 flex items-end justify-between gap-2">
            <div>
              <p className="text-3xl font-extrabold tracking-tight text-gray-900">
                {compact.format(sel.revenue ?? 0)}
              </p>
              <p className="text-sm text-gray-500">
                income in {sel.fy} · spent {compact.format(sel.expenses ?? 0)}
              </p>
            </div>
            {opinion && (
              <span
                className={cn(
                  'rounded-full px-2.5 py-1 text-xs font-semibold',
                  OPINION_STYLE[opinion] ?? 'bg-gray-100 text-gray-700'
                )}
                title="The Commission on Audit's opinion on that year's financial statements"
              >
                {opinion} opinion
              </span>
            )}
          </div>
          <div className="h-40">
            <ResponsiveContainer>
              <BarChart
                data={chart}
                barGap={1}
                onClick={s =>
                  s?.activeTooltipIndex != null &&
                  setFy(years[Number(s.activeTooltipIndex)]?.fy ?? null)
                }
                style={{ cursor: 'pointer' }}
              >
                <CartesianGrid vertical={false} stroke="#eef2f7" />
                <XAxis dataKey="fy" tick={{ fontSize: 10 }} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  formatter={v => millions(Number(v))}
                  labelFormatter={l => `20${l}`}
                  cursor={{ fill: '#eef4fd' }}
                />
                <Bar
                  isAnimationActive={false}
                  dataKey="Income"
                  fill="#2a78d6"
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  isAnimationActive={false}
                  dataKey="Spending"
                  fill="#eb6834"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#2a78d6]" />
            Income
            <span className="ml-3 mr-1 inline-block h-2 w-2 rounded-sm bg-[#eb6834]" />
            Spending · tap a year
          </p>
        </>
      )}
    </Peek>
  );
}

/* -------------------------------------------------------------- Projects */

function ProjectsPeek() {
  const live = useLive(loadProjects);
  const [picked, setPicked] = useState<string | null>(null);
  const town = live.data?.filter(p => IN_TOWN.test(p.description)) ?? [];
  const total = town.reduce((s, p) => s + p.budget, 0);
  const done = town.filter(p => p.status === 'Completed').length;
  const cats = PROJECT_CATEGORIES.map(c => {
    const rows = town.filter(p => categoryOf(p) === c);
    return { ...c, rows, php: rows.reduce((s, p) => s + p.budget, 0) };
  }).filter(c => c.rows.length);
  const cat = cats.find(c => c.name === picked) ?? cats[0];
  const top = [...(cat?.rows ?? [])]
    .sort((a, b) => b.budget - a.budget)
    .slice(0, 3);

  return (
    <Peek
      peekRef={live.ref}
      error={live.error}
      icon={HardHat}
      eyebrow="DPWH Projects"
      title="What's being built in town"
      to="/projects"
      cta="See all public works"
    >
      {live.data && cat && (
        <>
          <Headline
            value={compact.format(total)}
            note={`${town.length} contracts · ${Math.round((done / town.length) * 100)}% completed`}
          />
          <div className="flex h-4 overflow-hidden rounded-full ring-1 ring-gray-100">
            {cats.map(c => (
              <button
                key={c.name}
                type="button"
                aria-label={`${c.name}: ${compact.format(c.php)}`}
                title={`${c.name}: ${compact.format(c.php)}`}
                onClick={() => setPicked(c.name)}
                className={cn(
                  'h-full transition-opacity',
                  c !== cat && 'opacity-40 hover:opacity-80'
                )}
                style={{
                  width: `${(c.php / total) * 100}%`,
                  background: c.color,
                }}
              />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {cats.map(c => (
              <Chip
                key={c.name}
                color={c.color}
                active={c === cat}
                onClick={() => setPicked(c.name)}
              >
                {c.name} · {c.rows.length}
              </Chip>
            ))}
          </div>
          <ul className="mt-4 divide-y divide-gray-100 text-sm">
            {top.map(p => (
              <li key={p.contractId} className="py-2">
                <p className="line-clamp-2 text-gray-800">{p.description}</p>
                <p className="text-xs text-gray-500">
                  {p.infraYear} · {p.budget ? compact.format(p.budget) : '—'} ·{' '}
                  {p.status}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Peek>
  );
}

/* ----------------------------------------------------------- Procurement */

function ProcurementPeek() {
  const live = useLive(loadAwards);
  const awards = live.data ?? [];
  const total = awards.reduce((s, a) => s + awardPhp(a), 0);
  const span = awards.map(a => Number(a.award_date.slice(0, 4)));
  const first = Math.max(Math.min(...span), Math.max(...span) - 9);
  const years = awards.length
    ? Array.from({ length: Math.max(...span) - first + 1 }, (_, i) =>
        String(first + i)
      )
    : [];
  const [picked, setPicked] = useState<string | null>(null);
  const year = picked ?? years.at(-1);
  const inYear = awards.filter(a => a.award_date.startsWith(year ?? '-'));
  const chart = years.map(y => ({
    y: y.slice(2),
    year: y,
    php:
      awards
        .filter(a => a.award_date.startsWith(y))
        .reduce((s, a) => s + awardPhp(a), 0) / 1e6,
  }));

  return (
    <Peek
      peekRef={live.ref}
      error={live.error}
      icon={ShoppingCart}
      eyebrow="Procurement"
      title="What the town buys, and from whom"
      to="/procurement"
      cta="Browse every contract"
    >
      {awards.length > 0 && (
        <>
          <Headline
            value={compact.format(total)}
            note={`${int.format(awards.length)} contracts awarded on PhilGEPS since ${Math.min(...span)}`}
          />
          <div className="h-28">
            <ResponsiveContainer>
              <BarChart
                data={chart}
                onClick={s =>
                  s?.activeTooltipIndex != null &&
                  setPicked(chart[Number(s.activeTooltipIndex)]?.year ?? null)
                }
                style={{ cursor: 'pointer' }}
              >
                <XAxis dataKey="y" tick={{ fontSize: 10 }} tickLine={false} />
                <Tooltip
                  formatter={v => [millions(Number(v)), 'Awarded']}
                  labelFormatter={l => `20${l}`}
                  cursor={{ fill: '#eef4fd' }}
                />
                <Bar
                  isAnimationActive={false}
                  dataKey="php"
                  radius={[3, 3, 0, 0]}
                >
                  {chart.map(c => (
                    <Cell
                      key={c.year}
                      fill={c.year === year ? '#2a78d6' : '#a9cbf3'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 mb-1 text-xs font-medium text-gray-500">
            Biggest awards in {year} · tap a year
          </p>
          <ul className="divide-y divide-gray-100 text-sm">
            {[...inYear]
              .sort((a, b) => awardPhp(b) - awardPhp(a))
              .slice(0, 3)
              .map(a => (
                <li key={a.id} className="py-2">
                  <p className="line-clamp-1 text-gray-800">{a.notice_title}</p>
                  <p className="line-clamp-1 text-xs text-gray-500">
                    {compact.format(awardPhp(a))} · {a.awardee_name}
                  </p>
                </li>
              ))}
            {inYear.length === 0 && (
              <li className="py-2 text-gray-500">
                No awards posted that year.
              </li>
            )}
          </ul>
        </>
      )}
    </Peek>
  );
}

/* --------------------------------------------------------------- Hazards */

// No listed place is in a mapped landslide zone, so landslide has no chip.
const HAZARD_CHIPS: { key: HazardKey; name: string; note: string }[] = [
  {
    key: 'surge',
    name: 'Storm surge',
    note: 'in the high zone if a typhoon pushes the sea more than 4 m high',
  },
  {
    key: 'flood',
    name: 'Flood',
    note: 'in the high or medium zone in a 100-year rain',
  },
];
const PLACE_ROWS: { key: PlaceType; name: string }[] = [
  { key: 'health', name: 'Health' },
  { key: 'school', name: 'Schools' },
  { key: 'hall', name: 'Halls' },
  { key: 'emergency', name: 'Emergency' },
];

function HazardPeek() {
  const [hazard, setHazard] = useState<HazardKey>('surge');
  const chip = HAZARD_CHIPS.find(h => h.key === hazard)!;
  const from = hazard === 'surge' ? 3 : 2;
  const hit = PLACES.filter(p => p[hazard] >= from).length;

  return (
    <Peek
      icon={MapPinned}
      eyebrow="Hazard map"
      title="What floods and storm surge could reach"
      to="/services/disaster-preparedness/hazard-map"
      cta="Open the hazard map"
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {HAZARD_CHIPS.map(h => (
          <Chip
            key={h.key}
            active={h.key === hazard}
            onClick={() => setHazard(h.key)}
          >
            {h.name}
          </Chip>
        ))}
      </div>
      <Headline
        value={`${hit} of ${PLACES.length} places`}
        note={`${chip.note}, by Project NOAH's maps`}
      />
      <ul className="space-y-2 text-sm">
        {PLACE_ROWS.map(row => {
          const places = PLACES.filter(p => p.type === row.key);
          const counts = [3, 2, 1, 0].map(level => ({
            level,
            n: places.filter(p => p[hazard] === level).length,
          }));
          return (
            <li key={row.key} className="flex items-center gap-3">
              <span className="w-20 shrink-0 text-gray-700">{row.name}</span>
              <div
                className="flex h-4 flex-1 gap-0.5 overflow-hidden rounded"
                role="img"
                aria-label={counts
                  .filter(c => c.n)
                  .map(c => `${c.n} ${LEVELS[c.level].toLowerCase()}`)
                  .join(', ')}
              >
                {counts.map(
                  c =>
                    c.n > 0 && (
                      <div
                        key={c.level}
                        title={`${LEVELS[c.level]}: ${c.n}`}
                        style={{ flexGrow: c.n, background: COLORS[c.level] }}
                      />
                    )
                )}
              </div>
              <span className="w-8 text-right text-xs text-gray-500">
                {places.length}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
        {[3, 2, 1, 0].map(level => (
          <span key={level} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ background: COLORS[level] }}
              aria-hidden
            />
            {LEVELS[level]}
          </span>
        ))}
      </div>
    </Peek>
  );
}

/* ----------------------------------------------------------- Land values */

function LandPeek() {
  const [name, setName] = useState('Ponong');
  const lots = BARANGAYS.find(b => b.name === name)!.lots;
  const range = (kind: 'residential' | 'commercial') => {
    const v = lots.map(l => l[kind]).filter(n => n != null);
    if (!v.length) return 'None listed';
    const [lo, hi] = [Math.min(...v), Math.max(...v)];
    return lo === hi
      ? `₱${int.format(lo)}`
      : `₱${int.format(lo)}–${int.format(hi)}`;
  };

  return (
    <Peek
      icon={Ruler}
      eyebrow="Land values"
      title="What the BIR says land is worth"
      to={`/services/taxes-property/zonal-values?barangay=${encodeURIComponent(name)}`}
      cta={`See every value in ${name}`}
    >
      <label
        htmlFor="peek-barangay"
        className="mb-1 block text-sm font-medium text-gray-700"
      >
        Barangay
      </label>
      <select
        id="peek-barangay"
        value={name}
        onChange={e => setName(e.target.value)}
        className="mb-5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
      >
        {BARANGAYS.map(b => (
          <option key={b.name}>{b.name}</option>
        ))}
      </select>
      <Headline value={range('residential')} note="per sqm, residential" />
      <Headline value={range('commercial')} note="per sqm, commercial" />
      <p className="text-sm text-gray-600">
        Used for national taxes when land is sold or transferred, not for your
        yearly real property tax.
      </p>
    </Peek>
  );
}

export default function Previews() {
  return (
    <section className="bg-gray-50 py-16">
      <div className="container mx-auto px-4">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary-600">
          Carigara at a glance
        </p>
        <h2 className="mt-1 text-3xl font-bold text-gray-900 md:text-4xl">
          Where the money goes, and who decides
        </h2>
        <p className="mt-2 mb-8 max-w-2xl text-gray-600">
          Live figures from public records. Tap the charts to dig in, or open
          any section for the full story.
        </p>
        <div className="grid gap-6 lg:grid-cols-3">
          <BudgetPeek />
          <OfficialsPeek />
          <AuditsPeek />
          <ProjectsPeek />
          <ProcurementPeek />
        </div>

        <h2 className="mt-14 mb-8 text-3xl font-bold text-gray-900 md:text-4xl">
          Your home and your land
        </h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <HazardPeek />
          <LandPeek />
        </div>
      </div>
    </section>
  );
}
