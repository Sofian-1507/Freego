import { useEffect, useId, useRef, useState } from 'react';
import { Icon, INPUT } from './ui';

// A dropdown in the app's own style, used instead of the browser's built-in <select>, whose
// list looks different on every system. It works with the mouse, a finger and the keyboard:
// Enter/Space/arrows open it, arrows move, Home/End jump, Enter picks, Esc or Tab closes.
// `options` is [{ value, label }]. A value can be a string or a number, and onChange gets it back as it was.
export default function Select({ value, onChange, options, placeholder = 'Choose…', ariaLabel, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0); // the highlighted row while the list is open
  const root = useRef(null);
  const listId = useId();

  const selectedIndex = options.findIndex((o) => String(o.value) === String(value));
  const selected = options[selectedIndex];

  const openList = () => {
    if (disabled) return;
    setActive(Math.max(selectedIndex, 0));
    setOpen(true);
  };
  const pick = (option) => {
    onChange(option.value);
    setOpen(false);
  };

  // Clicking or tapping anywhere else closes it
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  // Keep the highlighted row in view in a long list
  useEffect(() => {
    if (open) root.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKeyDown = (e) => {
    if (disabled) return;
    const last = options.length - 1;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openList(); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, last)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(last); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (options[active]) pick(options[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`${INPUT} flex items-center justify-between gap-gutter-sm text-left disabled:opacity-60 disabled:cursor-not-allowed`}
      >
        <span className={`truncate ${selected ? '' : 'text-light-on-surface-variant'}`}>{selected ? selected.label : placeholder}</span>
        <Icon name="expand_more" className={`shrink-0 text-light-on-surface-variant transition-transform duration-state-change ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute z-30 left-0 right-0 mt-gutter-xs max-h-64 overflow-y-auto py-gutter-xs bg-light-surface-container-lowest rounded shadow-[0_4px_16px_rgba(50,50,53,0.14)] ring-1 ring-light-outline-variant"
        >
          {options.map((option, i) => {
            const isSelected = i === selectedIndex;
            return (
              <li
                key={String(option.value)}
                role="option"
                aria-selected={isSelected}
                data-active={i === active}
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(option)}
                className={`flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm cursor-pointer font-body text-body-md min-h-[44px] ${
                  i === active ? 'bg-light-surface-container' : ''
                } ${isSelected ? 'text-accent' : 'text-light-on-surface'}`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && <Icon name="check" className="shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
