import type { InputHTMLAttributes } from 'react';
import { Search } from 'lucide-react';

/** A plain form, so Enter opens /search?q=… from any page. */
export default function SearchBox(
  props: InputHTMLAttributes<HTMLInputElement>
) {
  return (
    <form action="/search" role="search" className="relative">
      <Search
        className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-gray-500"
        aria-hidden
      />
      <input
        type="search"
        name="q"
        aria-label="Search this site"
        placeholder="What do you need?"
        autoComplete="off"
        enterKeyHint="search"
        className="w-full rounded-lg border border-gray-400 bg-white py-3 pr-4 pl-10 text-base text-gray-900 focus:border-primary-500 focus:ring-2 focus:ring-primary-500 focus:outline-none"
        {...props}
      />
    </form>
  );
}
