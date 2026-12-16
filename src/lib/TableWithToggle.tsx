/**
 * Table component with view toggle functionality
 */

import {
  Children,
  isValidElement,
  type ReactNode,
  type HTMLAttributes,
  useState,
  useEffect,
} from 'react';
import { Table, List } from 'lucide-react';
import { type TypographyTheme } from './typographyThemes';

type Cell = { children?: ReactNode };

// Rows of cells, each cell kept as React nodes so links and bold text survive.
// react-markdown passes the source element to custom components as `node`.
const rowsOf = (children: ReactNode): ReactNode[][] =>
  Children.toArray(children).flatMap(el => {
    if (!isValidElement<Cell & { node?: { tagName?: string } }>(el)) return [];
    const tag = typeof el.type === 'string' ? el.type : el.props.node?.tagName;
    if (tag !== 'tr') return rowsOf(el.props.children);
    return [
      Children.toArray(el.props.children)
        .filter(cell => isValidElement<Cell>(cell))
        .map(cell => cell.props.children),
    ];
  });

const isBlank = (node: ReactNode) =>
  Children.toArray(node).every(n => typeof n === 'string' && !n.trim());

// Custom Table Component with view toggle
export const TableWithToggle = ({
  children,
  theme,
  ...props
}: {
  children: ReactNode;
  theme: TypographyTheme;
} & HTMLAttributes<HTMLTableElement>) => {
  const [viewMode, setViewMode] = useState<'table' | 'list'>('table');
  const [isMobile, setIsMobile] = useState(false);

  // Set responsive default view
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 640); // sm breakpoint
    };

    // Check on mount
    checkScreenSize();

    // Listen for resize events
    window.addEventListener('resize', checkScreenSize);

    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Set default view based on screen size
  useEffect(() => {
    if (isMobile) {
      setViewMode('list');
    } else {
      setViewMode('table');
    }
  }, [isMobile]);

  const [headers = [], ...rows] = viewMode === 'list' ? rowsOf(children) : [];

  return (
    <div className="-mx-4 sm:mx-0 mb-6">
      {/* View Toggle Buttons */}
      <div className="flex justify-end mb-4 gap-2 px-4 sm:px-0">
        <button
          onClick={() => setViewMode('table')}
          className={`px-3 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${
            viewMode === 'table'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <Table size={16} />
          Table
        </button>
        <button
          onClick={() => setViewMode('list')}
          className={`px-3 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${
            viewMode === 'list'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <List size={16} />
          List
        </button>
      </div>

      {viewMode === 'table' ? (
        <div className="overflow-x-auto">
          <table
            className={`${theme.components.table} sticky-table`}
            style={
              {
                '--first-col-width': '12rem',
              } as React.CSSProperties
            }
            {...props}
          >
            {children}
          </table>
        </div>
      ) : (
        <div className="space-y-4 px-4 sm:px-0">
          {rows.map((row, index) => (
            <div
              key={index}
              className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm mx-2 sm:mx-0"
            >
              <div className="grid gap-3">
                {row.map((cell, i) =>
                  isBlank(cell) ? null : isBlank(headers[i]) ? (
                    <div
                      key={i}
                      className={`text-sm ${
                        i === 0
                          ? 'font-semibold text-gray-800'
                          : 'text-gray-700'
                      }`}
                    >
                      {cell}
                    </div>
                  ) : (
                    <div
                      key={i}
                      className="flex flex-col sm:flex-row sm:items-center"
                    >
                      <div className="font-semibold text-gray-800 text-sm mb-1 sm:mb-0 sm:w-1/3 sm:pr-4">
                        {headers[i]}:
                      </div>
                      <div className="text-gray-700 text-sm sm:w-2/3">
                        {cell}
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
