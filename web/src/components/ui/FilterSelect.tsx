import React, { useState, useRef, useEffect, useMemo } from 'react';
import { cn } from '../../lib/utils';

export interface FilterSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  containerClassName?: string;
}

interface ParsedOption {
  value: string;
  label: string;
}

export const FilterSelect = React.forwardRef<HTMLSelectElement, FilterSelectProps>(
  ({ className, containerClassName, children, value, onChange, disabled, 'aria-label': ariaLabel }, _ref) => {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const options = useMemo<ParsedOption[]>(() => {
      const result: ParsedOption[] = [];
      React.Children.forEach(children, (child) => {
        if (
          React.isValidElement<{ value?: string | number; children?: React.ReactNode }>(child) &&
          child.type === 'option'
        ) {
          const rawVal = child.props.value !== undefined ? String(child.props.value) : String(child.props.children ?? '');
          const rawLabel = String(child.props.children ?? rawVal);
          result.push({ value: rawVal, label: rawLabel });
        }
      });
      return result;
    }, [children]);

    const currentValue = value !== undefined ? String(value) : options[0]?.value ?? '';
    const selectedOption = options.find((o) => o.value === currentValue) ?? options[0];

    useEffect(() => {
      if (!open) return;
      const handleOutsideClick = (event: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
          setOpen(false);
        }
      };
      const handleEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.removeEventListener('mousedown', handleOutsideClick);
        document.removeEventListener('keydown', handleEscape);
      };
    }, [open]);

    const handleSelect = (optValue: string) => {
      if (onChange) {
        const syntheticEvent = {
          target: { value: optValue },
          currentTarget: { value: optValue },
        } as unknown as React.ChangeEvent<HTMLSelectElement>;
        onChange(syntheticEvent);
      }
      setOpen(false);
    };

    return (
      <div ref={containerRef} className={cn('relative w-full sm:w-auto', containerClassName)}>
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className={cn(
            'w-full sm:w-[220px] h-11 pl-4 pr-9 bg-surface-card border border-sand-200/80 hover:border-sand-300 rounded-lg text-left text-sm text-sand-800 font-medium focus:outline-none focus:border-sand-400 focus:bg-white transition-colors flex items-center justify-between cursor-pointer disabled:opacity-50',
            open && 'border-sand-400 bg-white',
            className
          )}
        >
          <span className="truncate">{selectedOption?.label ?? 'Select...'}</span>
          <span className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
            <svg
              className={cn('w-4 h-4 text-sand-400 transition-transform duration-200', open && 'rotate-180 text-sand-700')}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M19 9l-7 7-7-7" />
            </svg>
          </span>
        </button>

        {open && (
          <div
            role="listbox"
            className="absolute left-0 sm:right-0 sm:left-auto top-full mt-1.5 z-50 w-full sm:min-w-[240px] max-h-64 overflow-y-auto custom-scrollbar rounded-lg border border-sand-200 bg-surface-card py-1.5 shadow-lg"
          >
            {options.map((opt) => {
              const isSelected = opt.value === currentValue;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={cn(
                    'w-full px-4 py-2 text-left text-sm transition-colors flex items-center justify-between',
                    isSelected
                      ? 'bg-organic-terracotta/50 text-sand-900 font-semibold'
                      : 'text-sand-600 hover:bg-sand-100/70 hover:text-sand-900 font-normal'
                  )}
                >
                  <span className="truncate pr-2">{opt.label}</span>
                  {isSelected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-cafe shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }
);

FilterSelect.displayName = 'FilterSelect';
