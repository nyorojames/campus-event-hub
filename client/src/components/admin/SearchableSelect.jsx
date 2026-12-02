import { useEffect, useState } from 'react';
import { Button, Form, InputGroup, ListGroup } from 'react-bootstrap';

/**
 * Lightweight searchable picker using a Bootstrap search input and inline ListGroup
 * (avoids native <select> dropdown arrows and clipping inside tables/cards).
 */
export default function SearchableSelect({
  id,
  options,
  value,
  onChange,
  placeholder,
  ariaLabel,
  noResultsText,
  disabled = false,
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  useEffect(() => {
    if (!value) {
      setQuery('');
    }
  }, [value]);

  const normalizedQuery = query.trim().toLocaleLowerCase('tr-TR');
  const filteredOptions = normalizedQuery
    ? options.filter((opt) => {
        const haystack = `${opt.label || ''} ${opt.sublabel || ''} ${opt.searchText || ''}`.toLocaleLowerCase('tr-TR');
        return haystack.includes(normalizedQuery);
      })
    : options;

  const displayValue = open ? query : selectedOption?.label || query;

  function handleSelect(option) {
    setQuery(option.label);
    setOpen(false);
    onChange(String(option.value));
  }

  function handleClear() {
    setQuery('');
    setOpen(false);
    onChange('');
  }

  return (
    <div>
      <InputGroup size="sm">
        <Form.Control
          id={id}
          type="search"
          size="sm"
          value={displayValue}
          placeholder={placeholder}
          aria-label={ariaLabel || placeholder}
          aria-expanded={open}
          autoComplete="off"
          disabled={disabled}
          onFocus={() => {
            setQuery(selectedOption ? '' : query);
            setOpen(true);
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (value) onChange('');
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
        />
        {(value || query) && (
          <Button
            type="button"
            variant="outline-secondary"
            size="sm"
            aria-label="Clear"
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
          >
            &times;
          </Button>
        )}
      </InputGroup>

      {open && (
        <ListGroup
          role="listbox"
          aria-label={ariaLabel || placeholder}
          className="mt-1 border rounded shadow-sm bg-white"
          style={{ maxHeight: '180px', overflowY: 'auto' }}
        >
          {filteredOptions.length === 0 ? (
            <ListGroup.Item className="small text-muted py-1 px-2">
              {noResultsText}
            </ListGroup.Item>
          ) : (
            filteredOptions.slice(0, 30).map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <ListGroup.Item
                  key={opt.value}
                  action
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  active={isSelected}
                  className="py-1 px-2 small text-start"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(opt)}
                >
                  <div className="fw-semibold">{opt.label}</div>
                  {opt.sublabel && (
                    <div
                      className={
                        isSelected ? 'small opacity-75' : 'small text-muted'
                      }
                    >
                      {opt.sublabel}
                    </div>
                  )}
                </ListGroup.Item>
              );
            })
          )}
        </ListGroup>
      )}
    </div>
  );
}
