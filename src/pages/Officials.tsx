import { useEffect, useMemo, useState } from 'react';
import { Award, ExternalLink, Landmark, Users, Vote } from 'lucide-react';
import SEO from '../components/SEO';
import { fmtInt } from '../vendor/bettergov-audits/utils/format';
import '../vendor/bettergov-audits/audits.css';

// Election winners and vote counts from Dynasties by BetterGov.ph
// (dynasties.bettergov.ph, CC0), built on the Open Halalan dataset. Styled
// with the audits.bettergov.ph classes vendored for /audits.
const SITE = 'https://dynasties.bettergov.ph';
const API = `${SITE}/api/v1/contests?province=leyte&town=carigara&candidates=1&limit=100`;
const PLACE = `${SITE}/province/leyte/carigara`;

type Candidate = {
  person_id: string;
  display_name: string;
  party: string;
  votes: number | null;
  won: number;
};
type Contest = {
  id: string;
  year: number;
  position: string;
  district: string;
  seats: number;
  candidates: Candidate[];
  margin: number | null;
};

const ORDER = [
  'MAYOR',
  'VICE MAYOR',
  'COUNCILOR',
  'MEMBER, HOUSE OF REPRESENTATIVES',
  'PROVINCIAL BOARD MEMBER',
];
const LABEL: Record<string, string> = {
  MAYOR: 'Mayor',
  'VICE MAYOR': 'Vice Mayor',
  COUNCILOR: 'Councilor (Sangguniang Bayan)',
  'MEMBER, HOUSE OF REPRESENTATIVES': 'Representative, Leyte 2nd District',
  'PROVINCIAL BOARD MEMBER': 'Provincial Board Member, 2nd District',
};
const LOCAL = ORDER.slice(0, 3);

const personLink = (id: string) => `${SITE}/person/leyte/${id}`;
const title = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s.'-])\p{L}/gu, c => c.toUpperCase())
    .replace(/\b(Ii|Iii|Iv)\b/g, r => r.toUpperCase());
const winners = (c?: Contest) =>
  (c?.candidates ?? []).filter(x => x.won).sort(byVotes);
const byVotes = (a: Candidate, b: Candidate) => (b.votes ?? 0) - (a.votes ?? 0);

function Name({ c }: { c: Candidate }) {
  return (
    <a href={personLink(c.person_id)} target="_blank" rel="noreferrer">
      {title(c.display_name)}
    </a>
  );
}

export default function Officials() {
  const [contests, setContests] = useState<Contest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => {
    fetch(API)
      .then(r => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then(r => setContests(r.data.contests))
      .catch(e => setError(String(e)));
  }, []);

  const d = useMemo(() => {
    if (!contests) return null;
    const years = [...new Set(contests.map(c => c.year))].sort((a, b) => a - b);
    const get = (y: number, p: string) =>
      contests.find(c => c.year === y && c.position === p);
    const byYear = (y: number) =>
      contests
        .filter(c => c.year === y)
        .sort((a, b) => ORDER.indexOf(a.position) - ORDER.indexOf(b.position));
    // Seats won in Carigara's own races, per person across all elections.
    const tally = new Map<string, { c: Candidate; years: number[] }>();
    for (const ct of contests) {
      if (!LOCAL.includes(ct.position)) continue;
      for (const c of ct.candidates.filter(x => x.won)) {
        const t = tally.get(c.person_id) ?? { c, years: [] };
        t.years.push(ct.year);
        tally.set(c.person_id, t);
      }
    }
    const repeat = [...tally.values()]
      .filter(t => t.years.length > 1)
      .sort(
        (a, b) => b.years.length - a.years.length || a.years[0] - b.years[0]
      );
    return { years, get, byYear, repeat };
  }, [contests]);

  const latest = d?.years.at(-1);
  const shown = year ?? latest;
  const mayor = latest ? winners(d?.get(latest, 'MAYOR'))[0] : undefined;
  const vice = latest ? winners(d?.get(latest, 'VICE MAYOR'))[0] : undefined;
  const mayorRace = latest ? d?.get(latest, 'MAYOR') : undefined;
  const councilTotal = latest
    ? (d?.get(latest, 'COUNCILOR')?.candidates.length ?? 0)
    : 0;

  return (
    <main className="flex-grow">
      <SEO
        title="Officials"
        description="Who Carigara, Leyte elected: the current mayor, vice mayor and councilors, and every local election result since 2001."
      />
      <div className="bga">
        <section className="ed-masthead">
          <div className="ed-masthead-inner">
            <div className="ed-masthead-meta">
              <span>Republic of the Philippines · Local elections</span>
              {d && (
                <span>
                  Municipality of Carigara · {d.years.length} elections ·{' '}
                  {d.years[0]}–{latest}
                </span>
              )}
            </div>
            <h1 className="ed-masthead-title">Who Carigara elected</h1>
            <p className="ed-masthead-lede">
              The <strong>mayor, vice mayor and Sangguniang Bayan</strong> the
              town voted in, the district officials who represent it, and every
              result going back to 2001.
            </p>
          </div>
        </section>

        <div className="app-main">
          {error && (
            <div className="card">
              <div className="card-body">
                The election data could not be loaded ({error}). See{' '}
                <a href={PLACE}>dynasties.bettergov.ph</a>.
              </div>
            </div>
          )}
          {!contests && !error && (
            <div className="card">
              <div className="card-body">Loading election results…</div>
            </div>
          )}

          {d && latest && (
            <>
              <div className="kpi-grid">
                {mayor && (
                  <div className="kpi-card">
                    <div className="kpi-header">
                      <span>Mayor</span>
                      <Landmark size={15} color="#0b4fd9" />
                    </div>
                    <div className="kpi-value" style={{ fontSize: 22 }}>
                      {title(mayor.display_name)}
                    </div>
                    <div className="kpi-sub">
                      <span>
                        {mayor.party} · {fmtInt(mayor.votes ?? 0)} votes
                        {mayorRace?.margin
                          ? `, won by ${fmtInt(mayorRace.margin)}`
                          : ''}
                      </span>
                    </div>
                  </div>
                )}
                {vice && (
                  <div className="kpi-card">
                    <div className="kpi-header">
                      <span>Vice Mayor</span>
                      <Award size={15} color="#eb6834" />
                    </div>
                    <div className="kpi-value" style={{ fontSize: 22 }}>
                      {title(vice.display_name)}
                    </div>
                    <div className="kpi-sub">
                      <span>
                        {vice.party} · {fmtInt(vice.votes ?? 0)} votes
                      </span>
                    </div>
                  </div>
                )}
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Sangguniang Bayan</span>
                    <Users size={15} color="#08286e" />
                  </div>
                  <div className="kpi-value">
                    {winners(d.get(latest, 'COUNCILOR')).length}
                  </div>
                  <div className="kpi-sub">
                    <span>
                      councilors elected from {councilTotal} candidates in{' '}
                      {latest}
                    </span>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Elections on record</span>
                    <Vote size={15} color="#006939" />
                  </div>
                  <div className="kpi-value">{d.years.length}</div>
                  <div className="kpi-sub">
                    <span>
                      {d.years[0]}–{latest}, vote counts from 2010
                    </span>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">
                      Officials elected in {latest}
                    </h3>
                    <p className="card-subtitle">
                      Term {latest}–{latest + 3}. The Sangguniang Bayan also
                      seats the Liga ng mga Barangay and SK federation
                      presidents, who are not elected town-wide and are not
                      listed here.
                    </p>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Position</th>
                        <th>Name</th>
                        <th>Party</th>
                        <th className="num">Votes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.byYear(latest).flatMap(ct =>
                        winners(ct).map(c => (
                          <tr key={ct.id + c.person_id}>
                            <td className="cell-secondary">
                              {LABEL[ct.position] ?? ct.position}
                            </td>
                            <td className="cell-primary">
                              <Name c={c} />
                            </td>
                            <td>{c.party}</td>
                            <td className="num mono">
                              {c.votes == null ? '—' : fmtInt(c.votes)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">Mayors and vice mayors</h3>
                    <p className="card-subtitle">
                      Winners of each election since 2001.
                    </p>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Election</th>
                        <th>Mayor</th>
                        <th>Vice Mayor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...d.years].reverse().map(y => {
                        const m = winners(d.get(y, 'MAYOR'))[0];
                        const v = winners(d.get(y, 'VICE MAYOR'))[0];
                        return (
                          <tr key={y}>
                            <td className="mono">{y}</td>
                            <td className="cell-primary">
                              {m ? <Name c={m} /> : '—'}
                              {m && (
                                <span className="cell-secondary">
                                  {' '}
                                  · {m.party}
                                </span>
                              )}
                            </td>
                            <td>
                              {v ? <Name c={v} /> : '—'}
                              {v && (
                                <span className="cell-secondary">
                                  {' '}
                                  · {v.party}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">Results by election</h3>
                    <p className="card-subtitle">
                      Every candidate and their votes. Before 2010 the dataset
                      has winners only.
                    </p>
                  </div>
                  <div
                    className="pill-group"
                    role="group"
                    aria-label="Election year"
                  >
                    {[...d.years].reverse().map(y => (
                      <button
                        key={y}
                        className={`pill-btn${y === shown ? ' active' : ''}`}
                        onClick={() => setYear(y)}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Position</th>
                        <th>Candidate</th>
                        <th>Party</th>
                        <th className="num">Votes</th>
                        <th>Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown &&
                        d.byYear(shown).flatMap(ct =>
                          [...ct.candidates].sort(byVotes).map((c, i) => (
                            <tr key={ct.id + c.person_id}>
                              <td className="cell-secondary">
                                {i === 0
                                  ? `${LABEL[ct.position] ?? ct.position}${
                                      ct.seats > 1 ? ` (${ct.seats} seats)` : ''
                                    }`
                                  : ''}
                              </td>
                              <td className="cell-primary">
                                <Name c={c} />
                              </td>
                              <td>{c.party}</td>
                              <td className="num mono">
                                {c.votes == null ? '—' : fmtInt(c.votes)}
                              </td>
                              <td>
                                {c.won ? (
                                  <span className="badge op-unmodified">
                                    Elected
                                  </span>
                                ) : null}
                              </td>
                            </tr>
                          ))
                        )}
                    </tbody>
                  </table>
                </div>
              </div>

              {d.repeat.length > 0 && (
                <div className="card">
                  <div className="card-header">
                    <div>
                      <h3 className="card-title">Elected more than once</h3>
                      <p className="card-subtitle">
                        Wins for mayor, vice mayor or councilor in Carigara
                        since 2001. People are matched across elections by name,
                        so a few may be split or merged by mistake.
                      </p>
                    </div>
                  </div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th className="num">Wins</th>
                          <th>Elections won</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.repeat.map(t => (
                          <tr key={t.c.person_id}>
                            <td className="cell-primary">
                              <Name c={t.c} />
                            </td>
                            <td className="num mono">{t.years.length}</td>
                            <td className="mono">{t.years.join(', ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">About this data</h3>
                </div>
                <div className="card-body" style={{ fontSize: 13 }}>
                  <p>
                    Results are official election returns compiled by{' '}
                    <a
                      href="https://robertrleung.github.io/OpenHalalan/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open Halalan
                    </a>
                    : winners from 2001, and every candidate's votes from 2010.
                    Officials who took office by succession or appointment after
                    an election are not shown.
                  </p>
                  <p>
                    Source:{' '}
                    <a href={PLACE} target="_blank" rel="noreferrer">
                      Dynasties by BetterGov.ph
                    </a>{' '}
                    (CC0), loaded live when you open this page. Names link to
                    each person's full record there.{' '}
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
