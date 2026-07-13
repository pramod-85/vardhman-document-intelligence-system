import React from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: boolean;
  outline?: boolean;
  dashed?: boolean;
  children?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-primary hover:bg-primary-hover text-white border-transparent',
  secondary: 'bg-input-solid hover:bg-gray-200 text-text-gray border-transparent',
  success: 'bg-success hover:brightness-95 text-white border-transparent',
  danger: 'bg-danger hover:brightness-95 text-white border-transparent',
  warning: 'bg-warning hover:brightness-95 text-white border-transparent',
  info: 'bg-info hover:brightness-95 text-white border-transparent',
  light: 'bg-page-bg hover:bg-gray-200 text-text-gray border-transparent',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'text-xs px-2.5 py-1.5',
  md: 'text-xs px-3 py-2',
  lg: 'text-sm px-4 py-2.5',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon = false,
  outline = false,
  dashed = false,
  className = '',
  children,
  disabled,
  ...props
}) => {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-md transition-all select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]';
  const border = outline || dashed
    ? `border-${dashed ? '2 border-dashed' : ''} ${variantStyles[variant].split(' ')[0]} border-current`
    : variantStyles[variant];
  const padding = icon ? 'p-2' : '';

  return (
    <button
      className={`${base} ${border} ${sizeStyles[size]} ${padding} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
};
