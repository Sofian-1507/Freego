import { useEffect, useState } from 'react';
import useDebounce from '../hooks/useDebounce';

// A text box that reports its value only after the user pauses typing
export default function SearchBar({ label, placeholder, value, onSearch }) {
  const [text, setText] = useState(value); // what is in the box right now
  const debounced = useDebounce(text);

  // If the value changes from outside (e.g. the Back button), update the box
  useEffect(() => setText(value), [value]);

  // Runs only when typing settles. `debounced === text` skips a stale earlier value.
  useEffect(() => {
    if (debounced === text && debounced !== value) onSearch(debounced);
  }, [debounced]);

  return (
    <input
      type="search"
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  );
}
