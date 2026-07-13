import React from 'react';

interface CardProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  toolbar?: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  title,
  subtitle,
  toolbar,
  className = '',
}) => {
  return (
    <div className={`card card-flush bg-card-bg border border-border rounded-lg ${className}`}>
      {(title || toolbar) && (
        <div className="card-header flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="card-title flex flex-col">
            {title && <span className="card-label font-bold text-text-dark text-base">{title}</span>}
            {subtitle && <span className="text-text-muted mt-1 font-semibold text-xs">{subtitle}</span>}
          </div>
          {toolbar && <div className="card-toolbar flex items-center gap-2">{toolbar}</div>}
        </div>
      )}
      <div className="card-body p-6 text-text-gray">
        {children}
      </div>
    </div>
  );
};
