import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/ApiError.js';
import { ticketsApi } from '../api/tickets.js';
import type { TicketDetail } from '../api/types.js';

interface UseTicketDetailResult {
  ticket: TicketDetail | null;
  loading: boolean;
  error: ApiError | null;
  notFound: boolean;
  refetch: () => void;
}

export function useTicketDetail(id: string | undefined): UseTicketDetailResult {
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const refetch = useCallback(() => {
    setReloadToken((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    let cancelled = false;

    async function load(ticketId: string): Promise<void> {
      setLoading(true);
      setError(null);
      setNotFound(false);

      try {
        const result = await ticketsApi.getById(ticketId);
        if (!cancelled) {
          setTicket(result);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 404) {
            setNotFound(true);
            setTicket(null);
          } else {
            setError(
              err instanceof ApiError ? err : new ApiError(500, 'UNKNOWN_ERROR', 'Failed to load ticket'),
            );
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load(id);

    return () => {
      cancelled = true;
    };
  }, [id, reloadToken]);

  return { ticket, loading, error, notFound, refetch };
}
