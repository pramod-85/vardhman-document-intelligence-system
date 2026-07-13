import React from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  variant?: 'solid' | 'flush';
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export const Select: React.FC<SelectProps> = ({
  variant = 'solid',
  label,
  error,
  options,
  placeholder,
  className = '',
  id,
  ...props
}) => {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="text-text-dark font-semibold text-sm block">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full rounded-md outline-none transition-all ${
          variant === 'flush' ? 'bg-transparent border-0 px-0' : 'bg-input-solid border-transparent focus:border-gray-400 px-4 py-3'
        } text-text-dark text-sm ${className}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <p className="text-danger text-xs mt-1">{error}</p>}
    </div>
  );
};