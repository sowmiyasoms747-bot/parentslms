import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ErrorState, TableSkeleton } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { useIsPhone } from '@/hooks/useMediaQuery';
import type { ApiError } from '@/services/http';
import { cn } from '@/utils/cn';

export interface DataTableProps<T> {
  columns: ColumnDef<T, unknown>[];
  data: T[] | undefined;
  loading?: boolean;
  error?: ApiError;
  onRetry?: () => void;
  empty: ReactNode;
  label: string;
  pageSize?: number;
  initialSort?: SortingState;
  /** On phones, tables become cards. */
  mobileCard?: (row: T) => ReactNode;
  rowClassName?: (row: T) => string | undefined;
  getRowId?: (row: T) => string;
}

export function DataTable<T>({
  columns,
  data,
  loading,
  error,
  onRetry,
  empty,
  label,
  pageSize = 10,
  initialSort = [],
  mobileCard,
  rowClassName,
  getRowId,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSort);
  const isPhone = useIsPhone();
  const table = useReactTable({
    data: data ?? [],
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId,
    initialState: { pagination: { pageSize } },
  });

  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (loading && !data) return <TableSkeleton />;
  if (!data || data.length === 0) return <>{empty}</>;

  const rows = table.getRowModel().rows;
  const pageCount = table.getPageCount();

  return (
    <div>
      {isPhone && mobileCard ? (
        <ul aria-label={label} className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className={cn('px-4 py-3', rowClassName?.(r.original))}>
              {mobileCard(r.original)}
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm" aria-label={label}>
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-y border-line bg-bg/60">
                  {hg.headers.map((h) => {
                    const sortable = h.column.getCanSort();
                    const dir = h.column.getIsSorted();
                    return (
                      <th
                        key={h.id}
                        scope="col"
                        aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : undefined}
                        className="whitespace-nowrap px-4 py-2.5 text-left text-th font-semibold uppercase text-muted"
                      >
                        {sortable ? (
                          <button
                            type="button"
                            onClick={h.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 rounded uppercase hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            {flexRender(h.column.columnDef.header, h.getContext())}
                            {dir === 'asc' ? (
                              <ArrowUp aria-hidden className="h-3 w-3" />
                            ) : dir === 'desc' ? (
                              <ArrowDown aria-hidden className="h-3 w-3" />
                            ) : (
                              <ChevronsUpDown aria-hidden className="h-3 w-3 opacity-50" />
                            )}
                          </button>
                        ) : (
                          flexRender(h.column.columnDef.header, h.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className={cn(
                    'border-b border-line last:border-0 hover:bg-bg/50',
                    rowClassName?.(r.original),
                  )}
                >
                  {r.getVisibleCells().map((c) => (
                    <td key={c.id} className="px-4 py-3 align-middle">
                      {flexRender(c.column.columnDef.cell, c.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pageCount > 1 && (
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[13px] text-muted">
          <span>
            Page {table.getState().pagination.pageIndex + 1} of {pageCount} · {data.length} items
          </span>
          <div className="flex gap-1">
            <Button
              size="icon-sm"
              variant="secondary"
              aria-label="Previous page"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft />
            </Button>
            <Button
              size="icon-sm"
              variant="secondary"
              aria-label="Next page"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
