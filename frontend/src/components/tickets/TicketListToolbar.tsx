import type { TicketStatus } from '../../api/types.js';
import { TICKET_STATUSES } from '../../constants/statusTransitions.js';

interface TicketListToolbarProps {
  search: string;
  selectedStatuses: TicketStatus[];
  onSearchChange: (value: string) => void;
  onStatusToggle: (status: TicketStatus) => void;
  onClearFilters: () => void;
}

export function TicketListToolbar({
  search,
  selectedStatuses,
  onSearchChange,
  onStatusToggle,
  onClearFilters,
}: TicketListToolbarProps) {
  const hasFilters = search.trim().length > 0 || selectedStatuses.length > 0;

  return (
    <div className="toolbar">
      <div className="toolbar-group">
        <label htmlFor="ticket-search">Search</label>
        <input
          id="ticket-search"
          type="search"
          value={search}
          placeholder="Search title or description"
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>

      <fieldset className="toolbar-group status-filter">
        <legend>Status filter</legend>
        <div className="checkbox-grid">
          {TICKET_STATUSES.map((status) => (
            <label key={status} className="checkbox-label">
              <input
                type="checkbox"
                checked={selectedStatuses.includes(status)}
                onChange={() => onStatusToggle(status)}
              />
              {status}
            </label>
          ))}
        </div>
      </fieldset>

      {hasFilters ? (
        <button type="button" className="button button-secondary" onClick={onClearFilters}>
          Clear filters
        </button>
      ) : null}
    </div>
  );
}
