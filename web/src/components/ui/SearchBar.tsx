import React from 'react';
import { cn } from '../../lib/utils';

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (e: React.FormEvent) => void;
  placeholder?: string;
  disabled?: boolean;
  actionText?: string;
  onActionClick?: () => void;
  isActionLoading?: boolean;
  actionLoadingText?: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search...',
  disabled = false,
  actionText,
  onActionClick,
  isActionLoading = false,
  actionLoadingText = 'Loading...',
  className = '',
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSubmit) onSubmit(e);
  };

  return (
    <form onSubmit={handleSubmit} className={cn('max-w-2xl relative group mb-8', className)}>
      <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
        <svg
          className="w-4 h-4 text-sand-400 group-focus-within:text-sand-700 transition-colors"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>
      <input
        type="text"
        placeholder={placeholder}
        className={cn(
          'w-full h-11 pl-10 bg-surface-card border border-sand-200/80 rounded-lg text-sm text-sand-900 placeholder:text-sand-400 focus:outline-none focus:border-sand-400 focus:bg-white transition-colors',
          actionText ? 'pr-28' : 'pr-4'
        )}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
      {actionText && (
        <button
          type="button"
          onClick={onActionClick || handleSubmit}
          disabled={disabled || isActionLoading || !value.trim()}
          className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-sand-900 text-white text-xs font-semibold tracking-wider uppercase rounded-md hover:bg-sand-800 disabled:opacity-40 transition-colors flex items-center justify-center"
        >
          {isActionLoading ? (
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>{actionLoadingText}</span>
            </div>
          ) : (
            actionText
          )}
        </button>
      )}
    </form>
  );
};
