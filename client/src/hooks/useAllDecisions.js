import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api';
import { listAllDecisions } from '../services/decisions';
import { numberDecisions } from '../utils/adr';

// Every decision plus its ADR number. `key` changes (e.g. the page) trigger a new fetch.
export default function useAllDecisions(key) {
  const [decisions, setDecisions] = useState(null); // null while loading
  const [error, setError] = useState('');
  const [count, setCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    listAllDecisions({ sort: 'newest' })
      .then((all) => {
        if (ignore) return;
        setDecisions(all);
        setError('');
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)));
    return () => {
      ignore = true;
    };
  }, [key, count]);

  const reload = useCallback(() => setCount((c) => c + 1), []);
  return { decisions, error, reload, ids: numberDecisions(decisions ?? []) };
}
