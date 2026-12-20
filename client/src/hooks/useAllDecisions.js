import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api';
import { listAllDecisions } from '../services/decisions';
import { numberDecisions } from '../utils/adr';

// The newest decisions (at most `max`) plus their ADR numbers, and how many exist in all.
// `key` changes trigger a new fetch.
export default function useAllDecisions(key, max = Infinity) {
  const [decisions, setDecisions] = useState(null); // null while loading
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [count, setCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    listAllDecisions({ sort: 'newest' }, max)
      .then(({ decisions: all, total: count }) => {
        if (ignore) return;
        setDecisions(all);
        setTotal(count);
        setError('');
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)));
    return () => {
      ignore = true;
    };
  }, [key, count, max]);

  const reload = useCallback(() => setCount((c) => c + 1), []);
  return { decisions, total, error, reload, ids: numberDecisions(decisions ?? []) };
}
