import { useState } from 'react';
import Icon from './Icon';

// Type a tag and press Enter or comma to add it
export default function TagsInput({ tags, onChange }) {
  const [text, setText] = useState('');

  const addTag = () => {
    const tag = text.trim().toLowerCase(); // the server stores tags in lowercase
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault(); // Enter would otherwise submit the whole form
      addTag();
    }
  };

  return (
    <div className="stack">
      <input
        aria-label="Add a tag"
        placeholder="Type a tag, press Enter"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={addTag} // don't lose a half-typed tag when Submit is clicked
      />
      <div className="row">
        {tags.map((tag) => (
          <span key={tag} className="tag">
            {tag}
            <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onChange(tags.filter((t) => t !== tag))}>
              <Icon name="close" />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
