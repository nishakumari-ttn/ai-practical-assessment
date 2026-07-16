import type { ReactNode } from 'react';

interface LoadingIndicatorProps {
  label?: string;
}

export function LoadingIndicator({ label = 'Loading…' }: LoadingIndicatorProps) {
  return (
    <div className="loading-indicator" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  message?: string;
  action?: ReactNode;
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {message ? <p>{message}</p> : null}
      {action}
    </div>
  );
}

interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({ title = 'Something went wrong', message, onRetry }: ErrorBannerProps) {
  return (
    <div className="error-banner" role="alert">
      <strong>{title}</strong>
      <p>{message}</p>
      {onRetry ? (
        <button type="button" className="button button-secondary" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

interface ApiStateViewProps {
  loading: boolean;
  error: string | null;
  isEmpty: boolean;
  emptyTitle: string;
  emptyMessage?: string;
  emptyAction?: ReactNode;
  onRetry?: () => void;
  loadingLabel?: string;
  children: ReactNode;
}

export function ApiStateView({
  loading,
  error,
  isEmpty,
  emptyTitle,
  emptyMessage,
  emptyAction,
  onRetry,
  loadingLabel,
  children,
}: ApiStateViewProps) {
  if (loading && isEmpty) {
    return <LoadingIndicator label={loadingLabel} />;
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={onRetry} />;
  }

  if (isEmpty) {
    return <EmptyState title={emptyTitle} message={emptyMessage} action={emptyAction} />;
  }

  return (
    <>
      {loading ? <p className="inline-status">Updating…</p> : null}
      {children}
    </>
  );
}
