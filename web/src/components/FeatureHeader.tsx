import React from 'react';

interface FeatureHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  children?: React.ReactNode;
}

/**
 * Reusable feature page header with editorial typography and open hairline structure.
 */
export const FeatureHeader: React.FC<FeatureHeaderProps> = ({
  title,
  subtitle,
  eyebrow,
  children,
}) => {
  return (
    <header className="pb-6 border-b border-sand-200/80 flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div className="flex-1 space-y-2">
        {eyebrow && (
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-sand-500">
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-3xl sm:text-4xl font-normal text-sand-900 tracking-tight leading-[1.15]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base font-light text-sand-600 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {children && <div className="flex-shrink-0">{children}</div>}
    </header>
  );
};
