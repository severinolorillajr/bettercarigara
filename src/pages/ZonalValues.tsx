import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { Link } from 'react-router';
import SEO from '../components/SEO';
import zonalValues from '../data/zonal-values.json';
import '../vendor/bettergov-audits/audits.css';

// src/data/zonal-values.json holds Carigara's part of BIR Department Order
// 011-2024, from BetterGov's "BIR Zonal Values, Linked to PSGC" (CC0). BIR
// leaves a street or vicinity blank when it repeats the row above; those are
// filled in, and all 561 values were checked against BIR's own workbook on
// 2026-12-16. Replace the file when BIR issues a new order for RDO 88.
type Barangay = {
  name: string;
  lots: {
    place: string;
    commercial: number | null;
    residential: number | null;
  }[];
  farm: Record<string, number>;
};
const BARANGAYS = zonalValues as Barangay[];
const NAMES = BARANGAYS.map(b => b.name);

// From the order's classification legend, reworded only where it abbreviates.
const FARM: Record<string, string> = {
  A1: 'Riceland, irrigated',
  A2: 'Riceland, unirrigated',
  A3: 'Upland',
  A4: 'Coconut land',
  A5: 'Citrus land',
  A6: 'Fishpond',
  A7: 'Swamp',
  A8: 'Nipa land',
  A9: 'Cotton land',
  A39: 'Seashore',
  A40: 'Resort',
  A50: 'Other agricultural land',
};

const WORKBOOK =
  'https://bir-cdn.bir.gov.ph/BIR/pdf/RDO%20No.%2088%20-%20Tacloban%20City,%20Leyte.zip';
const DATASET = 'https://data.bettergov.ph/datasets/17';

const peso = (n: number | null) =>
  n == null ? '—' : `₱${n.toLocaleString('en-PH')}`;

export default function ZonalValues() {
  const [name, setName] = useQueryState(
    'barangay',
    parseAsStringLiteral(NAMES)
  );
  const b = BARANGAYS.find(x => x.name === name);

  return (
    <main className="flex-grow">
      <SEO
        title="BIR zonal values"
        description="Look up the BIR zonal value of land in any of Carigara's 49 barangays: the price per square meter used to tax a sale or transfer."
      />
      <div className="bga">
        <section className="ed-masthead">
          <div className="ed-masthead-inner">
            <div className="ed-masthead-meta">
              <span>Bureau of Internal Revenue · RDO 88, Tacloban City</span>
              <span>DO 011-2024 · in effect since February 17, 2024</span>
            </div>
            <h1 className="ed-masthead-title">BIR zonal values in Carigara</h1>
            <p className="ed-masthead-lede">
              The <strong>zonal value</strong> is the BIR's price per square
              meter for land. It is used for national taxes when land is sold or
              transferred, not for your yearly real property tax.
            </p>
          </div>
        </section>

        <div className="app-main">
          <div className="card">
            <div className="toolbar">
              <label htmlFor="barangay">Barangay</label>
              <select
                id="barangay"
                className="filter-select"
                value={name ?? ''}
                onChange={e =>
                  setName(NAMES.find(n => n === e.target.value) ?? null)
                }
              >
                <option value="">Choose a barangay</option>
                {NAMES.map(n => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <span>Values are in pesos per square meter.</span>
            </div>
            {!b && (
              <div className="card-body">
                Choose a barangay to see its values.
              </div>
            )}
            {b && (
              <div className="table-wrap">
                <table className="data-table">
                  <caption className="sr-only">
                    Residential and commercial land in {b.name}, per square
                    meter
                  </caption>
                  <thead>
                    <tr>
                      {/* Tight letters keep all three columns on a phone screen. */}
                      <th style={{ letterSpacing: 0 }}>Where the lot is</th>
                      <th className="num" style={{ letterSpacing: 0 }}>
                        Residential
                      </th>
                      <th className="num" style={{ letterSpacing: 0 }}>
                        Commercial
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {b.lots.map(l => (
                      <tr key={l.place}>
                        <td className="cell-primary">{l.place}</td>
                        <td className="num mono">{peso(l.residential)}</td>
                        <td className="num mono">{peso(l.commercial)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {b && Object.keys(b.farm).length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Agricultural land in {b.name}</h2>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Type of land</th>
                      <th>BIR code</th>
                      <th className="num">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(b.farm).map(([code, value]) => (
                      <tr key={code}>
                        <td className="cell-primary">{FARM[code]}</td>
                        <td className="mono">{code}</td>
                        <td className="num mono">{peso(value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">How to use these values</h2>
            </div>
            <div
              className="card-body space-y-3 [&_a]:underline"
              style={{ fontSize: 14 }}
            >
              <p>
                Multiply the value by the lot's area. A 200 sqm lot at ₱2,000
                per sqm has a zonal value of ₱400,000.
              </p>
              <p>
                The BIR uses the zonal value only if it is higher than both the
                price in the notarized deed and the fair market value in the
                assessor's schedule. Otherwise the highest of those applies.
              </p>
              <p>
                Your yearly{' '}
                <Link to="/services/taxes-property/pay-real-property-tax">
                  real property tax
                </Link>{' '}
                is based on the assessed value in your{' '}
                <Link to="/services/taxes-property/get-or-update-a-tax-declaration">
                  tax declaration
                </Link>
                , which the Municipal Assessor sets.
              </p>
              <p>
                <strong>Confirm with the BIR before you sign or file.</strong>{' '}
                This is an unofficial copy. The law provides for zonal values to
                be adjusted every three years, so a newer order may replace this
                one. The BIR office for Carigara is RDO 88 in Tacloban City.
              </p>
              <p>
                Source:{' '}
                <a href={WORKBOOK} target="_blank" rel="noreferrer">
                  BIR schedule for RDO 88
                </a>{' '}
                (ZIP, Excel), Department Order 011-2024, by way of{' '}
                <a href={DATASET} target="_blank" rel="noreferrer">
                  BetterGov.ph's zonal values dataset
                </a>{' '}
                (CC0), retrieved 2026-12-16. Street names are as the BIR spells
                them.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
