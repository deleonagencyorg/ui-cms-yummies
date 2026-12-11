import { useTranslation } from 'react-i18next';
import './spinner.css';

type SpinnerSize = 'sm' | 'md' | 'lg' | 'xl';
type SpinnerColor = 'primary' | 'accent' | 'white' | 'current';

interface SpinnerProps {
  size?: SpinnerSize;
  color?: SpinnerColor;
  className?: string;
}

export function Spinner({
  size = 'md',
  color = 'primary',
  className = '',
}: SpinnerProps) {
  const { t } = useTranslation();
  const classes = [
    'spinner',
    `spinner--${size}`,
    `spinner--${color}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} role="status" aria-label={t('spinner.loading')}>
      <span className="sr-only">{t('spinner.loading')}</span>
    </span>
  );
}

interface PageLoaderProps {
  message?: string;
  className?: string;
}

export function PageLoader({
  message,
  className = '',
}: PageLoaderProps) {
  const { t } = useTranslation();
  const classes = ['page-loader', className].filter(Boolean).join(' ');

  return (
    <div className={classes} role="status" aria-label={t('spinner.pageLoading')}>
      <Spinner size="xl" color="primary" />
      {message && (
        <p className="page-loader__message" aria-live="polite">
          {message}
        </p>
      )}
    </div>
  );
}
