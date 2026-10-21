import React from 'react';
import { cn } from '../../lib/utils';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          "flex h-11 w-full rounded-lg border border-sand-200/80 bg-surface-card px-3.5 py-2 text-sm text-sand-900 transition-colors hover:border-sand-300 focus:border-sand-400 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:bg-sand-50",
          error && "border-sand-500",
          className
        )}
        {...props}
      />
    );
  }
);
Select.displayName = 'Select';
