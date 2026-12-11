import * as React from 'react';
import { cn } from '@/utils/cn';

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  elevated?: boolean;
}

export function Card({ className, elevated = false, children, ...props }: CardProps) {
  return (
    <article
      className={cn(
        'flex flex-col rounded-2xl border border-[#E1EAE4] bg-white p-5 sm:p-6 text-[#1B2838]',
        elevated
          ? 'shadow-[0_12px_32px_-10px_rgba(22,42,35,0.1),0_2px_6px_rgba(22,42,35,0.04)]'
          : 'shadow-[0_4px_20px_-6px_rgba(22,42,35,0.06),0_1px_3px_rgba(22,42,35,0.03)]',
        className
      )}
      {...props}
    >
      {children}
    </article>
  );
}

export function CardHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <header className={cn('mb-3.5 flex items-start justify-between gap-3', className)} {...props}>
      {children}
    </header>
  );
}

export function CardTitle({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 className={cn('text-base font-semibold tracking-tight text-[#1B2838]', className)} {...props}>
      {children}
    </h2>
  );
}

export function CardContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('min-w-0 flex-1 text-sm text-[#4E6073]', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <footer
      className={cn('mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#EDF3EF] pt-3.5', className)}
      {...props}
    >
      {children}
    </footer>
  );
}
