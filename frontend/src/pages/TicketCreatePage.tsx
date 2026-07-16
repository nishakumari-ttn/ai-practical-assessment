import { TicketForm } from '../components/tickets/TicketForm.js';
import { ErrorBanner, LoadingIndicator } from '../components/ui/StateViews.js';
import { useUsers } from '../hooks/useUsers.js';

export function TicketCreatePage() {
  const { users, loading, error } = useUsers();

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <div>
          <h1>Create ticket</h1>
          <p className="page-subtitle">New tickets are created with status Open.</p>
        </div>
      </div>

      {error ? <ErrorBanner message={error.message} /> : null}
      {loading ? <LoadingIndicator label="Loading users…" /> : null}
      {!loading && !error ? <TicketForm users={users} usersLoading={loading} /> : null}
    </div>
  );
}
