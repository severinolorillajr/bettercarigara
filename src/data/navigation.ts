import type { NavigationItem } from '../types';
import { serviceCategories as servicesData } from './yamlLoader';

interface Subcategory {
  name: string;
  slug: string;
}

interface Category {
  category: string;
  slug: string;
  subcategories: Subcategory[];
}

export const mainNavigation: NavigationItem[] = [
  {
    label: 'Services',
    href: '/services',
    children: (servicesData.categories as Category[]).map(category => ({
      label: category.category,
      href: `/services/${category.slug}`,
    })),
  },
  {
    label: 'Government',
    href: '/government/departments',
  },
  {
    label: 'Budget',
    href: '/budget',
  },
  {
    label: 'Audits',
    href: '/audits',
  },
  {
    label: 'Projects',
    href: '/projects',
  },
  {
    label: 'Procurement',
    href: '/procurement',
  },
  {
    label: 'Officials',
    href: '/officials',
  },
];

// Layout follows bettersolano.org's footer: brand, two link columns, then
// the cost-and-contribute column.
export const footerNavigation = {
  mainSections: [
    {
      title: 'Quick Links',
      links: [
        { label: 'About the Portal', href: '/about' },
        { label: 'All Services', href: '/services' },
        { label: 'Budget 2027', href: '/budget' },
        { label: 'COA Audits', href: '/audits' },
        { label: 'DPWH Projects', href: '/projects' },
        { label: 'Procurement', href: '/procurement' },
        { label: 'Elected Officials', href: '/officials' },
        {
          label: "Citizen's Charter",
          href: 'https://drive.google.com/file/d/1EapQs5yUxjG8LqlXJ2f6MTpmZPC9cl5-/view',
        },
      ],
    },
    {
      title: 'Resources',
      links: [
        { label: 'Open Data Philippines', href: 'https://data.gov.ph' },
        { label: 'Freedom of Information', href: 'https://www.foi.gov.ph' },
        {
          label: 'Full Disclosure Policy Portal',
          href: 'https://fdpp.dilg.gov.ph/fdpp/report',
        },
        {
          label: 'Carigara Business Permits Online',
          href: 'https://bpbc.ibpls.com/carigaraleyte/login',
        },
        {
          label: "Mayor's Office Facebook",
          href: 'https://www.facebook.com/ed13ong',
        },
        { label: 'BLGF Portal', href: 'https://blgf.gov.ph/' },
        { label: 'CMCI DTI Portal', href: 'https://cmci.dti.gov.ph/' },
      ],
    },
  ],
  repo: 'https://github.com/severinolorillajr/bettercarigara',
  volunteer: 'https://bettergov.ph/join-us',
  // Our own Facebook page; the rest are BetterGov.ph's community channels.
  socialLinks: [
    { label: 'Facebook', href: 'https://www.facebook.com/bettercarigara.org' },
    { label: 'Discord', href: 'https://discord.gg/bettergovph' },
    { label: 'GitHub', href: 'https://github.com/bettergovph' },
  ],
};
