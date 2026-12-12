import { useCallback, useEffect, useState } from 'react';
import api, { getApiErrorMessage } from '../api/axios';

export function useIssues(params = {}, enabled = true) {
  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 50, pages: 1 });
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');

  const serializedParams = JSON.stringify(params);

  const fetchIssues = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError('');
    try {
      const parsed = JSON.parse(serializedParams);
      const cleanParams = Object.fromEntries(
        Object.entries(parsed).filter(([, v]) => v !== undefined && v !== '' && v !== 'all')
      );
      const { data } = await api.get('/issues', { params: cleanParams });
      setIssues(data.issues || []);
      setPagination(data.pagination || { total: 0, page: 1, limit: 50, pages: 1 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load issues.'));
    } finally {
      setLoading(false);
    }
  }, [serializedParams, enabled]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  return { issues, setIssues, pagination, loading, error, refetch: fetchIssues };
}
