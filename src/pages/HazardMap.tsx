import { useEffect, useRef, useState } from 'react';
import type { ImageOverlay, Map as LeafletMap } from 'leaflet';
import { Link } from 'react-router';
import SEO from '../components/SEO';
import data from '../data/hazard-map.json';
import '../vendor/bettergov-audits/audits.css';

// public/hazards/*.webp are drawn from the Project NOAH vector tiles that
// BetterGov hosts (data.bettergov.ph/datasets/22), cut to the box in
// hazard-map.json. The same file has the town boundary and the places, from
// OpenStreetMap, each with the NOAH level (0 = none mapped) at its location.
// Made 2026-12-16. NOAH's 5- and 25-year flood maps have nothing inside
// Carigara, so they are left out: a blank map would read as "no flooding".
type HazardKey = 'flood' | 'landslide' | 'surge';
type PlaceType = 'emergency' | 'health' | 'school' | 'hall';
type Place = Record<HazardKey, number> & {
  name: string;
  type: PlaceType;
  lat: number;
  lon: number;
};
const PLACES = data.facilities as Place[];
const BOUNDS = data.bounds as [[number, number], [number, number]];
const BOUNDARY = data.boundary as [number, number][][];

const LEVELS = ['None mapped', 'Low', 'Medium', 'High'];
// Must match the colors drawn into the images.
const COLORS = ['', '#f7d154', '#f0801f', '#a81313'];

// Scenarios and level meanings follow the metadata files NOAH ships with the
// maps. BetterGov's README gives higher storm surge bands; NOAH's own file and
// its papers agree on "more than 4 m" for Advisory 4.
const HAZARDS: Record<
  HazardKey,
  { label: string; scenario: string; levels: [string, string, string] }
> = {
  flood: {
    label: 'Flood',
    scenario:
      'Flooding from a 100-year rain: rain so heavy it has about a 1% chance of happening in any year.',
    levels: [
      'up to 0.5 m deep',
      '0.5 to 1.5 m deep, or shallower but fast-flowing',
      'more than 1.5 m deep, or shallower but very fast-flowing',
    ],
  },
  landslide: {
    label: 'Landslide',
    scenario: 'Slopes that could fail, and where the debris could run.',
    levels: [
      'build only with continuous monitoring',
      'build only with slope protection and continuous monitoring',
      'no dwelling zone',
    ],
  },
  surge: {
    label: 'Storm surge',
    scenario:
      'Storm Surge Advisory 4, the worst of four levels: a typhoon pushing the sea more than 4 m high.',
    levels: [
      'up to 0.5 m deep',
      '0.5 to 1.5 m deep, or shallower but fast-flowing',
      'more than 1.5 m deep, or shallower but very fast-flowing',
    ],
  },
};
const KEYS = Object.keys(HAZARDS) as HazardKey[];
// A hazard that reaches none of the places gets a sentence, not a column.
const REACHING = KEYS.filter(k => PLACES.some(p => p[k] > 0));
const NOT_REACHING = KEYS.filter(k => !REACHING.includes(k));

const TYPES: Record<
  PlaceType,
  { label: string; letter: string; color: string }
> = {
  emergency: { label: 'Emergency services', letter: 'E', color: '#6b21a8' },
  health: {
    label: 'Hospitals and health centers',
    letter: 'H',
    color: '#0f766e',
  },
  school: { label: 'Schools', letter: 'S', color: '#0b4fd9' },
  hall: {
    label: 'Municipal and barangay halls',
    letter: 'B',
    color: '#334155',
  },
};
const TYPE_KEYS = Object.keys(TYPES) as PlaceType[];

function Level({ n }: { n: number }) {
  if (!n) return <span className="cell-secondary">{LEVELS[0]}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        aria-hidden
        className="inline-block h-3 w-3"
        style={{ background: COLORS[n] }}
      />
      {LEVELS[n]}
    </span>
  );
}

function popup(p: Place) {
  const el = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = p.name;
  el.append(name);
  for (const k of KEYS) {
    const line = document.createElement('div');
    line.textContent = `${HAZARDS[k].label}: ${LEVELS[p[k]]}`;
    el.append(line);
  }
  return el;
}

function HazardLayers({ hazard }: { hazard: HazardKey }) {
  const box = useRef<HTMLDivElement>(null);
  const overlay = useRef<ImageOverlay>(null);
  const shown = useRef(hazard);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let map: LeafletMap | undefined;
    let gone = false;
    // Leaflet loads only when this page is opened.
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
      .then(([{ default: L }]) => {
        if (gone || !box.current) return;
        map = L.map(box.current, {
          scrollWheelZoom: false,
          minZoom: 10,
          maxBounds: L.latLngBounds(BOUNDS).pad(0.3),
        });
        // ponytail: OSM's public tile server, fine at this site's traffic
        // (operations.osmfoundation.org/policies/tiles); move to a paid host
        // if the page gets busy.
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Hazards: Project NOAH',
        }).addTo(map);
        overlay.current = L.imageOverlay(
          `/hazards/${shown.current}.webp`,
          BOUNDS,
          { opacity: 0.6 }
        ).addTo(map);
        L.polygon(BOUNDARY, {
          color: '#08286e',
          weight: 2,
          fill: false,
          interactive: false,
        }).addTo(map);
        for (const p of PLACES) {
          const t = TYPES[p.type];
          L.marker([p.lat, p.lon], {
            title: p.name,
            alt: p.name,
            icon: L.divIcon({
              className: '',
              iconSize: [20, 20],
              html: `<span style="display:block;width:20px;height:20px;border-radius:50%;border:1.5px solid #fff;background:${t.color};color:#fff;font:700 11px/17px sans-serif;text-align:center">${t.letter}</span>`,
            }),
          })
            .bindPopup(() => popup(p))
            .addTo(map);
        }
        // Not the boundary, which runs far out to sea.
        map.fitBounds(PLACES.map(p => [p.lat, p.lon] as [number, number]));
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      overlay.current = null;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    shown.current = hazard;
    overlay.current?.setUrl(`/hazards/${hazard}.webp`);
  }, [hazard]);

  if (failed)
    return (
      <div className="card-body">
        The map could not be loaded. The table below has the same levels for
        each place.
      </div>
    );
  // isolate: keeps Leaflet's high z-indexes under the site's menus.
  return (
    <div
      ref={box}
      role="region"
      aria-label="Hazard map of Carigara"
      className="isolate h-[65vh] min-h-[360px]"
    />
  );
}

export default function HazardMap() {
  const [hazard, setHazard] = useState<HazardKey>('flood');
  const h = HAZARDS[hazard];

  return (
    <main className="flex-grow">
      <SEO
        title="Hazard map"
        description="Flood, landslide and storm surge hazard maps of Carigara, Leyte, with the hazard level at every school, health center and barangay hall."
      />
      <div className="bga">
        <section className="ed-masthead">
          <div className="ed-masthead-inner">
            <div className="ed-masthead-meta">
              <span>Project NOAH hazard maps</span>
              <span>Municipality of Carigara · {PLACES.length} places</span>
            </div>
            <h1 className="ed-masthead-title">Hazard map of Carigara</h1>
            <p className="ed-masthead-lede">
              Where <strong>floods, landslides and storm surge</strong> could
              reach, and which schools, health centers and halls are in the way.
            </p>
          </div>
        </section>

        <div className="app-main">
          <div className="card">
            <div className="card-body" style={{ fontSize: 14 }}>
              <strong>For planning, not for emergencies.</strong> These maps
              show what could happen, not what is happening now. In a typhoon or
              heavy rain, follow the MDRRMO's evacuation orders.{' '}
              <Link
                className="underline"
                to="/services/disaster-preparedness/call-for-emergency-medical-help-or-patient-transport"
              >
                MDRRMO emergency numbers
              </Link>
            </div>
          </div>

          <div className="card">
            <div className="toolbar">
              <div className="pill-group" role="group" aria-label="Hazard">
                {KEYS.map(k => (
                  <button
                    key={k}
                    className={`pill-btn${k === hazard ? ' active' : ''}`}
                    aria-pressed={k === hazard}
                    onClick={() => setHazard(k)}
                  >
                    {HAZARDS[k].label}
                  </button>
                ))}
              </div>
            </div>
            <div className="card-body space-y-2" style={{ fontSize: 14 }}>
              <p>{h.scenario}</p>
              <ul className="space-y-1">
                {h.levels.map((text, i) => (
                  <li key={i}>
                    <strong>
                      <Level n={i + 1} />
                    </strong>
                    : {text}
                  </li>
                ))}
              </ul>
              <p>
                No color means no hazard was mapped there. It does not mean the
                place is safe.
              </p>
            </div>
            <HazardLayers hazard={hazard} />
            <div
              className="card-body flex flex-wrap gap-x-5 gap-y-2"
              style={{ fontSize: 13 }}
            >
              {TYPE_KEYS.map(k => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="inline-block h-5 w-5 rounded-full text-center text-[11px] font-bold leading-5 text-white"
                    style={{ background: TYPES[k].color }}
                  >
                    {TYPES[k].letter}
                  </span>
                  {TYPES[k].label}
                </span>
              ))}
            </div>
          </div>

          {NOT_REACHING.length > 0 && (
            <p className="mb-4" style={{ fontSize: 14 }}>
              None of the places listed below is inside a mapped{' '}
              {NOT_REACHING.map(k => HAZARDS[k].label.toLowerCase()).join(
                ' or '
              )}{' '}
              zone.
            </p>
          )}

          {TYPE_KEYS.map(k => (
            <div className="card" key={k}>
              <div className="card-header">
                <h2 className="card-title">{TYPES[k].label}</h2>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Place</th>
                      {REACHING.map(x => (
                        <th key={x} style={{ letterSpacing: 0 }}>
                          {HAZARDS[x].label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {PLACES.filter(p => p.type === k).map(p => (
                      <tr key={p.name}>
                        <td className="cell-primary">{p.name}</td>
                        {REACHING.map(x => (
                          <td key={x}>
                            <Level n={p[x]} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">About this map</h2>
            </div>
            <div
              className="card-body space-y-3 [&_a]:underline"
              style={{ fontSize: 14 }}
            >
              <p>
                Levels in the tables are read from the NOAH maps at one point
                per building, usually its center. A place near the edge of a
                zone could fall on either side. The maps are computer models,
                not surveys of each lot.
              </p>
              <p>
                NOAH also has 5-year and 25-year flood maps, but they do not
                cover Carigara. Floods smaller than the one shown here are more
                frequent.
              </p>
              <p>
                Places, their names and the town boundary come from volunteers
                on OpenStreetMap, so some may be missing, out of date or
                slightly off. Being listed does not mean a building is an
                official evacuation center; ask the MDRRMO which ones are.
              </p>
              <p>
                Sources:{' '}
                <a
                  href="https://data.bettergov.ph/datasets/22"
                  target="_blank"
                  rel="noreferrer"
                >
                  Project NOAH hazard maps
                </a>{' '}
                (DOST, PAGASA and UP NIGS; hosted by BetterGov.ph) and{' '}
                <a
                  href="https://www.openstreetmap.org/relation/5426223"
                  target="_blank"
                  rel="noreferrer"
                >
                  OpenStreetMap
                </a>
                , both under the{' '}
                <a
                  href="https://opendatacommons.org/licenses/odbl/1-0/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Database License
                </a>
                , retrieved 2026-12-16. The place data on this page is shared
                under the same license.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
