import React from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost' | 'dark';
  size?: 'default' | 'pill';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'default', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex h-11 items-center justify-center gap-2 rounded-lg text-xs sm:text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed",
          {
            "bg-organic-terracotta/65 text-sand-900 hover:bg-organic-terracotta/90 focus-visible:outline-sand-400": variant === 'primary',
            "bg-sand-900 text-white hover:bg-sand-800 focus-visible:outline-sand-900": variant === 'dark',
            "border border-sand-200/80 bg-surface-card text-sand-800 hover:bg-sand-100/60 focus-visible:outline-sand-400": variant === 'outline',
            "bg-transparent text-sand-700 hover:bg-sand-100/60 hover:text-sand-900 focus-visible:outline-sand-400": variant === 'ghost',
          },
          {
            "px-4 py-2": size === 'default',
            "px-7 py-2": size === 'pill',
          },
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
