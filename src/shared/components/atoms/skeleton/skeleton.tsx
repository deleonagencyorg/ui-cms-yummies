import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import './skeleton.css';

type SkeletonVariant = 'text' | 'circular' | 'rectangular';

interface SkeletonProps {
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  lines?: number;
  className?: string;
}

function toCssValue(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return `${value}px`;
  return value;
}

export function Skeleton({
  variant = 'text',
  width,
  height,
  lines = 1,
  className = '',
}: SkeletonProps) {
  const { t } = useTranslation();
  const baseClasses = [
    'skeleton',
    `skeleton--${variant}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // For text variant with multiple lines, render a group
  if (variant === 'text' && lines > 1) {
    return (
      <div
        className="skeleton__lines"
        role="status"
        aria-label={t('skeleton.loading')}
        style={{ width: toCssValue(width) }}
      >
        {Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            className={baseClasses}
            style={{
              height: toCssValue(height),
            }}
            aria-hidden="true"
          />
        ))}
      </div>
    );
  }

  // Circular: width and height should be equal
  const resolvedWidth = toCssValue(width);
  const resolvedHeight = toCssValue(height);

  const style: CSSProperties = {};
  if (resolvedWidth) style.width = resolvedWidth;
  if (resolvedHeight) style.height = resolvedHeight;

  // For circular, ensure both dimensions match if only one is provided
  if (variant === 'circular') {
    if (resolvedWidth && !resolvedHeight) style.height = resolvedWidth;
    if (resolvedHeight && !resolvedWidth) style.width = resolvedHeight;
  }

  return (
    <span
      className={baseClasses}
      role="status"
      aria-label={t('skeleton.loading')}
      style={style}
    />
  );
}
