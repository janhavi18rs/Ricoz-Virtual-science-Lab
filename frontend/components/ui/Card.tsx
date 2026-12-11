import * as React from 'react';
import { cn } from '@/utils/cn';

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  elevated?: boolean;
}

export function Card({ className, elevated = false, children, ...props }: CardProps) {
  return (
    <article
      className={cn(
        'flex flex-col rounded-xl border border-slate-200 bg-white p-5 text-slate-900',
        elevated ? 'shadow-md' : 'shadow-xs',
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
    <header className={cn('mb-3 flex items-start justify-between gap-3', className)} {...props}>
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
    <h2 className={cn('text-base font-semibold tracking-tight text-slate-900', className)} {...props}>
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
    <div className={cn('min-w-0 flex-1 text-sm text-slate-600', className)} {...props}>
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
      className={cn('mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3', className)}
      {...props}
    >
      {children}
    </footer>
  );
}
