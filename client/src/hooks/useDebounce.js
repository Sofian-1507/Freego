import { useEffect, useState } from 'react';

// Returns value only after it has stopped changing for `delay` milliseconds
export default function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    // If value changes again first, this cancels the old timer
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
