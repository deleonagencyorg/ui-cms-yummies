import './meter.css';

interface MeterProps {
  value: number;
  max?: number;
  /** What is being measured, for screen readers. */
  label: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
  className?: string;
}

export function Meter({ value, max = 100, label, tone = 'default', className = '' }: MeterProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className={['meter', `meter--${tone}`, className].filter(Boolean).join(' ')}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}
