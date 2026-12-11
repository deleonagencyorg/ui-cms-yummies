import { useId, useRef, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { CloseIcon } from '@/shared/components/atoms/icons';
import { useDialog } from '@/shared/hooks';
import './modal.css';

interface ModalProps {
  title: ReactNode;
  description?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClose: () => void;
  /** Stays in view while the body scrolls. */
  footer?: ReactNode;
  /** Makes the dialog a form, with the footer's submit button inside it. */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  /**
   * Closes on Escape and on a press outside. Leave it off for anything with
   * fields: one stray click would throw away what was typed.
   */
  dismissible?: boolean;
  children: ReactNode;
}

export function Modal({
  title,
  description,
  size = 'md',
  onClose,
  footer,
  onSubmit,
  dismissible = false,
  children,
}: ModalProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  useDialog(cardRef, dismissible ? onClose : undefined);

  const content = (
    <>
      <div className="modal__body">{children}</div>
      {footer && <div className="modal__footer">{footer}</div>}
    </>
  );

  return createPortal(
    <div
      className="modal"
      onMouseDown={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose();
      }}
      // React sends events through portals to the parent component. Without
      // this, a form in here would also submit the form that opened it.
      onSubmit={(e) => e.stopPropagation()}
    >
      <div
        ref={cardRef}
        className={`modal__card modal__card--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="modal__header">
          <div>
            <h2 id={titleId} className="modal__title">{title}</h2>
            {description && <p className="modal__description">{description}</p>}
          </div>
          <button type="button" className="modal__close" aria-label={t('modal.close')} onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        {onSubmit ? (
          <form className="modal__content" onSubmit={onSubmit}>{content}</form>
        ) : (
          <div className="modal__content">{content}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
