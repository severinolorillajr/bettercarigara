import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQueryState } from 'nuqs';
import SEO from '../components/SEO';
import SearchBox from '../components/SearchBox';
import { searchPages, type SearchPage } from '../lib/search';

export default function Search() {
  const [query, setQuery] = useQueryState('q', { defaultValue: '' });
  const [pages, setPages] = useState<SearchPage[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    import('../lib/searchIndex')
      .then(m => m.searchIndex)
      .then(setPages)
      .catch(() => setFailed(true));
  }, []);

  const { results, partial } = useMemo(
    () => searchPages(pages ?? [], query),
    [pages, query]
  );

  const typed = query.trim();
  const count = `${results.length} result${results.length === 1 ? '' : 's'}`;
  const status = failed
    ? 'Search did not load. Check your connection and reload the page.'
    : !typed
      ? 'Type what you need, such as “birth certificate” or “garbage”.'
      : !pages
        ? 'Searching…'
        : !results.length
          ? `No results for “${typed}”. Check the spelling, or try one word.`
          : partial
            ? `No page has all of those words. Closest matches:`
            : `${count} for “${typed}”`;

  return (
    <main className="container mx-auto max-w-3xl px-4 py-8">
      <SEO
        title="Search"
        description="Search services, offices and public records of Carigara, Leyte."
      />
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Search</h1>
      <SearchBox
        value={query}
        onChange={e => setQuery(e.target.value || null)}
        autoFocus
      />
      <p role="status" className="mt-6 mb-4 text-sm text-gray-600">
        {status}
      </p>

      <ul className="space-y-3">
        {results.map(({ page, excerpt }) => (
          <li key={page.url}>
            <Link
              to={page.url}
              className="group block rounded-lg border border-gray-200 p-4 transition-colors hover:border-primary-300 hover:bg-primary-50"
            >
              <span className="text-xs font-medium text-gray-600">
                {page.category}
              </span>
              <h2 className="mt-1 text-base font-semibold text-gray-900 group-hover:text-primary-700">
                {page.name}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {excerpt ?? page.description}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      {(failed || (typed && pages && !results.length)) && (
        <p className="text-sm">
          <Link to="/services" className="text-primary-600 underline">
            Browse all services
          </Link>
        </p>
      )}
    </main>
  );
}
