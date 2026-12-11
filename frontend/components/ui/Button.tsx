import * as React from 'react';
import { cn } from '@/utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#2E8B68] text-white hover:bg-[#247154] focus-visible:outline-[#2E8B68] shadow-[0_2px_10px_-2px_rgba(46,139,104,0.38)]',
  secondary:
    'bg-[#4F4B7A] text-white hover:bg-[#413D66] focus-visible:outline-[#4F4B7A] shadow-[0_2px_10px_-2px_rgba(79,75,122,0.3)]',
  outline:
    'border border-[#D5E1DA] bg-white text-[#1B2838] hover:border-[#BED1C6] hover:bg-[#F5F9F7] focus-visible:outline-[#2E8B68]',
  ghost:
    'bg-transparent text-[#4E6073] hover:bg-[#EDF4F0] hover:text-[#1B2838] focus-visible:outline-[#2E8B68]',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-base gap-2',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      type = 'button',
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-150',
          'focus-visible:outline-2 focus-visible:outline-offset-2',
          'disabled:pointer-events-none disabled:opacity-50',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...props}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
