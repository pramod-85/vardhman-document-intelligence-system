import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: 'solid' | 'flush';
  label?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({
  variant = 'solid',
  label,
  error,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="text-text-dark font-semibold text-sm block">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full rounded-md outline-none transition-all ${
          variant === 'flush' ? 'bg-transparent border-0 px-0' : 'bg-input-solid border-transparent focus:border-gray-400 px-4 py-3'
        } text-text-dark placeholder-text-muted text-sm ${className}`}
        {...props}
      />
      {error && <p className="text-danger text-xs mt-1">{error}</p>}
    </div>
  );
};