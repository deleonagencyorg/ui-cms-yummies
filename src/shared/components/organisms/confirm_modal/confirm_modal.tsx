import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/components/atoms/button';
import { useDialog } from '@/shared/hooks';
import './confirm_modal.css';

type ConfirmVariant = 'danger' | 'warning';

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  loading?: boolean;
}

function DangerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

const ICON_MAP: Record<ConfirmVariant, () => ReactNode> = {
  danger: DangerIcon,
  warning: WarningIcon,
};

export function ConfirmModal({ open, ...rest }: ConfirmModalProps) {
  return open ? <ConfirmDialog {...rest} /> : null;
}

function ConfirmDialog({
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  loading = false,
}: Omit<ConfirmModalProps, 'open'>) {
  const { t } = useTranslation();
  const id = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const close = () => {
    if (!loading) onClose();
  };
  useDialog(cardRef, close);

  const IconComponent = ICON_MAP[variant];

  return createPortal(
    <div
      className="confirm-modal__backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={cardRef}
        className="confirm-modal__card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        tabIndex={-1}
      >
        <div className={`confirm-modal__icon confirm-modal__icon--${variant}`}>
          <IconComponent />
        </div>

        <h2 className="confirm-modal__title" id={`${id}-title`}>{title}</h2>
        <div className="confirm-modal__description" id={`${id}-description`}>{description}</div>

        <div className="confirm-modal__actions">
          <Button variant="ghost" onClick={close} disabled={loading} data-autofocus>
            {cancelLabel ?? t('confirmModal.cancel')}
          </Button>
          <Button variant={variant === 'danger' ? 'danger' : 'secondary'} onClick={onConfirm} loading={loading}>
            {confirmLabel ?? t('confirmModal.delete')}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
