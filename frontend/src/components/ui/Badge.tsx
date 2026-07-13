import React from 'react';

type BadgeVariant = 'primary' | 'success' | 'danger' | 'warning' | 'info' | 'secondary';
type BadgeSize = 'sm' | 'md' | 'lg';
type BadgeShape = 'square' | 'circle';

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  light?: boolean;
  shape?: BadgeShape;
  className?: string;
  children: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, { solid: string; light: string }> = {
  primary: { solid: 'bg-primary text-white', light: 'bg-primary-light text-primary' },
  success: { solid: 'bg-success text-white', light: 'bg-success-light text-success' },
  danger: { solid: 'bg-danger text-white', light: 'bg-danger-light text-danger' },
  warning: { solid: 'bg-warning text-[#FFFFFF]', light: 'bg-warning-light text-[#B45309]' },
  info: { solid: 'bg-info text-white', light: 'bg-info-light text-info' },
  secondary: { solid: 'bg-gray-200 text-text-gray', light: 'bg-input-solid text-text-gray' },
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'text-[0.7rem] px-1.5 py-0.5',
  md: 'text-[0.75rem] px-2 py-0.5',
  lg: 'text-[0.8rem] px-2.5 py-1',
};

const shapeStyles: Record<BadgeShape, string> = {
  square: 'rounded-md',
  circle: 'rounded-full',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'primary',
  size = 'md',
  light = false,
  shape = 'square',
  className = '',
  children,
}) => {
  const colorClass = light ? variantStyles[variant].light : variantStyles[variant].solid;

  return (
    <span
      className={`inline-flex items-center font-semibold ${colorClass} ${sizeStyles[size]} ${shapeStyles[shape]} ${className}`}
    >
      {children}
    </span>
  );
};