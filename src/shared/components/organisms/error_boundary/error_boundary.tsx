/* eslint-disable react-refresh/only-export-components -- an error boundary has to be a class */
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import './error_boundary.css';

function WarningTriangleIcon() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function DefaultFallback({ error, onReset }: { error: Error; onReset: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="error-boundary" role="alert">
      <div className="error-boundary__card">
        <div className="error-boundary__icon">
          <WarningTriangleIcon />
        </div>
        <h2 className="error-boundary__heading">{t('errorBoundary.title')}</h2>
        <p className="error-boundary__message">{error.message}</p>
        <button
          className="error-boundary__retry"
          type="button"
          onClick={onReset}
        >
          {t('errorBoundary.tryAgain')}
        </button>
      </div>
    </div>
  );
}

interface ErrorBoundaryProps {
  children: ReactNode;
  /** A change here, such as a new page, clears the error. */
  resetKey?: string;
  fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode);
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.props.onError?.(error, errorInfo);
  }

  componentDidUpdate(previous: ErrorBoundaryProps): void {
    if (this.state.hasError && previous.resetKey !== this.props.resetKey) this.reset();
  }

  reset = (): void => {
    this.setState({
      hasError: false,
      error: null,
    });
  };

  render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      const { fallback } = this.props;
      const { error } = this.state;

      // Render function fallback
      if (typeof fallback === 'function') {
        return fallback(error, this.reset);
      }

      // ReactNode fallback
      if (fallback !== undefined) {
        return fallback;
      }

      // Default fallback
      return <DefaultFallback error={error} onReset={this.reset} />;
    }

    return this.props.children;
  }
}
