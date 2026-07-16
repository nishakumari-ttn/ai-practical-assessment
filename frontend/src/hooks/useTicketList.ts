import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/ApiError.js';
import { ticketsApi } from '../api/tickets.js';
import type { PaginatedTickets, TicketListParams } from '../api/types.js';

interface UseTicketListResult {
  data: PaginatedTickets | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

export function useTicketList(params: TicketListParams): UseTicketListResult {
  const [data, setData] = useState<PaginatedTickets | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const refetch = useCallback(() => {
    setReloadToken((value) => value + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);

      try {
        const result = await ticketsApi.list(params);
        if (!cancelled) {
          setData(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err : new ApiError(500, 'UNKNOWN_ERROR', 'Failed to load tickets'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [params, reloadToken]);

  return { data, loading, error, refetch };
}
