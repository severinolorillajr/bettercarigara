// Holds the text of every page, so import it only when someone searches.
import {
  getCategorySubcategories,
  governmentCategories,
  serviceCategories,
} from '../data/yamlLoader';
import { interpolate } from './markdownLoader';
import { markdownToText, type SearchPage } from './search';

// "&search" makes these separate copies. Without it, Vite would share the
// page files with the document viewer and search would download each one.
const files = import.meta.glob<string>('../../content/*/*/*.md', {
  query: '?raw&search',
  import: 'default',
  eager: true,
});
const data = import.meta.glob<Record<string, unknown>>(
  '../../content/*/*/*.json',
  { import: 'default', eager: true }
);

// Pages that are code, not markdown.
const APP_PAGES: SearchPage[] = [
  {
    url: '/officials',
    name: 'Elected officials',
    description: 'The mayor, vice mayor and councilors of Carigara.',
    category: 'Transparency',
    keywords: 'mayor vice councilor kagawad konsehal sangguniang bayan ong',
  },
  {
    url: '/budget',
    name: 'Budget',
    description: 'National projects and funds set aside for Carigara.',
    category: 'Transparency',
    keywords: 'money spending funds infrastructure pondo',
  },
  {
    url: '/projects',
    name: 'DPWH projects',
    description: 'Roads, flood control and buildings in Carigara.',
    category: 'Transparency',
    keywords: 'public works contractor construction bridge proyekto',
  },
  {
    url: '/procurement',
    name: 'Procurement',
    description: 'What the municipality buys, and who it buys from.',
    category: 'Transparency',
    keywords: 'bidding bids contract supplier philgeps',
  },
  {
    url: '/audits',
    name: 'COA audits',
    description: 'What state auditors found in Carigara’s accounts.',
    category: 'Transparency',
    keywords: 'commission on audit findings corruption report',
  },
  {
    url: '/about',
    name: 'About this site',
    description: 'Who runs Better Carigara and where its data comes from.',
    category: 'About',
    keywords: 'contact source bettergov volunteer',
  },
];

async function load(): Promise<SearchPage[]> {
  const sections = [
    ['services', serviceCategories.categories],
    ['government', governmentCategories.categories],
  ] as const;
  const groups = await Promise.all(
    sections.flatMap(([section, categories]) =>
      categories.map(async ({ slug, category }) => {
        const { pages } = await getCategorySubcategories(slug);
        return pages.map((p): SearchPage => {
          const file = `../../content/${section}/${slug}/${p.slug}`;
          const md = files[`${file}.md`];
          return {
            url: `/${section}/${slug}/${p.slug}`,
            name: p.name,
            description: p.description ?? '',
            category,
            text: md && markdownToText(interpolate(md, data[`${file}.json`])),
          };
        });
      })
    )
  );
  return [...groups.flat(), ...APP_PAGES];
}

export const searchIndex = load();
