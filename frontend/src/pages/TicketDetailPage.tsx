import { Link, useParams } from 'react-router-dom';
import { CommentForm, CommentList } from '../components/tickets/CommentSection.js';
import {
  StatusTransitionPanel,
  TicketEditForm,
  TicketMetaGrid,
} from '../components/tickets/TicketDetailSections.js';
import { ApiStateView, EmptyState, ErrorBanner } from '../components/ui/StateViews.js';
import { useTicketDetail } from '../hooks/useTicketDetail.js';
import { useUsers } from '../hooks/useUsers.js';

export function TicketDetailPage() {
  const { id } = useParams();
  const { ticket, loading, error, notFound, refetch } = useTicketDetail(id);
  const { users, loading: usersLoading, error: usersError } = useUsers();

  if (notFound) {
    return (
      <div className="page">
        <EmptyState
          title="Ticket not found"
          message="The ticket you requested does not exist or may have been removed."
          action={
            <Link to="/tickets" className="button button-primary">
              Back to tickets
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <Link to="/tickets" className="back-link">
            ← Back to tickets
          </Link>
          <h1>{ticket?.title ?? 'Ticket details'}</h1>
        </div>
      </div>

      <ApiStateView
        loading={loading}
        error={error?.message ?? null}
        isEmpty={!loading && !ticket}
        emptyTitle="Ticket not found"
        onRetry={refetch}
        loadingLabel="Loading ticket…"
      >
        {ticket ? (
          <div className="detail-layout">
            <TicketMetaGrid ticket={ticket} />

            {usersError ? <ErrorBanner message={usersError.message} /> : null}

            {!usersLoading && !usersError ? (
              <>
                <TicketEditForm ticket={ticket} users={users} onUpdated={refetch} />
                <StatusTransitionPanel ticket={ticket} onUpdated={refetch} />
              </>
            ) : null}

            <section className="panel">
              <h2>Comments</h2>
              <CommentList comments={ticket.comments} />
              {!usersLoading && !usersError ? (
                <CommentForm ticketId={ticket.id} users={users} onCreated={refetch} />
              ) : null}
            </section>
          </div>
        ) : null}
      </ApiStateView>
    </div>
  );
}
