import { type ReactNode } from 'react';
import './badge.css';

type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'error' | 'accent';
type BadgeSize = 'sm' | 'md';

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  children: ReactNode;
  /** Leading status dot. Turn it off for labels that are not a status. */
  dot?: boolean;
  className?: string;
}

export function Badge({
  variant = 'default',
  size = 'md',
  children,
  dot = true,
  className = '',
}: BadgeProps) {
  const classes = [
    'badge',
    `badge--${variant}`,
    `badge--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes}>
      {dot && <span className="badge__dot" aria-hidden="true" />}
      <span className="badge__label">{children}</span>
    </span>
  );
}
