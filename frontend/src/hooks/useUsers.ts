import { useEffect, useState } from 'react';
import { ApiError } from '../api/ApiError.js';
import { usersApi } from '../api/users.js';
import type { UserSummary } from '../api/types.js';

interface UseUsersResult {
  users: UserSummary[];
  loading: boolean;
  error: ApiError | null;
}

export function useUsers(): UseUsersResult {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);

      try {
        const result = await usersApi.list();
        if (!cancelled) {
          setUsers(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err : new ApiError(500, 'UNKNOWN_ERROR', 'Failed to load users'));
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
  }, []);

  return { users, loading, error };
}
