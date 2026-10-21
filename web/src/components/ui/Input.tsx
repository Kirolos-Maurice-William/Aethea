import React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-11 w-full rounded-lg border border-sand-200/80 bg-surface-card px-3.5 py-2 text-sm text-sand-900 transition-colors placeholder:text-sand-400 hover:border-sand-300 focus:border-sand-400 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:bg-sand-50",
          error && "border-sand-500",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
