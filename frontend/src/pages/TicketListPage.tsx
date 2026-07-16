import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { TicketStatus } from '../api/types.js';
import { TicketListToolbar } from '../components/tickets/TicketListToolbar.js';
import { PaginationControls, TicketTable } from '../components/tickets/TicketTable.js';
import { ApiStateView } from '../components/ui/StateViews.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useTicketList } from '../hooks/useTicketList.js';

export function TicketListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInput = searchParams.get('q') ?? '';
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const selectedStatuses = useMemo(
    () => searchParams.getAll('status') as TicketStatus[],
    [searchParams],
  );
  const page = Number(searchParams.get('page') ?? '1') || 1;

  const listParams = useMemo(
    () => ({
      q: debouncedSearch || undefined,
      status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
      page,
    }),
    [debouncedSearch, page, selectedStatuses],
  );

  const { data, loading, error, refetch } = useTicketList(listParams);

  function updateParams(updater: (params: URLSearchParams) => void): void {
    const next = new URLSearchParams(searchParams);
    updater(next);
    setSearchParams(next);
  }

  function handleSearchChange(value: string): void {
    updateParams((params) => {
      if (value) {
        params.set('q', value);
      } else {
        params.delete('q');
      }
      params.delete('page');
    });
  }

  function handleStatusToggle(status: TicketStatus): void {
    updateParams((params) => {
      const current = params.getAll('status');
      params.delete('status');
      const next = current.includes(status)
        ? current.filter((value) => value !== status)
        : [...current, status];
      for (const value of next) {
        params.append('status', value);
      }
      params.delete('page');
    });
  }

  function handleClearFilters(): void {
    updateParams((params) => {
      params.delete('q');
      params.delete('status');
      params.delete('page');
    });
  }

  function handlePageChange(nextPage: number): void {
    updateParams((params) => {
      params.set('page', String(nextPage));
    });
  }

  const tickets = data?.data ?? [];
  const hasFilters = searchInput.trim().length > 0 || selectedStatuses.length > 0;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Tickets</h1>
          <p className="page-subtitle">Search, filter, and manage support tickets.</p>
        </div>
        <Link to="/tickets/new" className="button button-primary">
          Create ticket
        </Link>
      </div>

      <TicketListToolbar
        search={searchInput}
        selectedStatuses={selectedStatuses}
        onSearchChange={handleSearchChange}
        onStatusToggle={handleStatusToggle}
        onClearFilters={handleClearFilters}
      />

      <ApiStateView
        loading={loading}
        error={error?.message ?? null}
        isEmpty={!loading && tickets.length === 0}
        emptyTitle={hasFilters ? 'No matching tickets' : 'No tickets yet'}
        emptyMessage={
          hasFilters
            ? 'Try adjusting your search or status filters.'
            : 'Create your first ticket to get started.'
        }
        emptyAction={
          hasFilters ? (
            <button type="button" className="button button-secondary" onClick={handleClearFilters}>
              Clear filters
            </button>
          ) : (
            <Link to="/tickets/new" className="button button-primary">
              Create ticket
            </Link>
          )
        }
        onRetry={refetch}
        loadingLabel="Loading tickets…"
      >
        <TicketTable tickets={tickets} />
        {data ? (
          <PaginationControls
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            onPageChange={handlePageChange}
          />
        ) : null}
      </ApiStateView>
    </div>
  );
}
