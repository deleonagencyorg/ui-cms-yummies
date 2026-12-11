import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useAnchoredPopover } from '@/shared/hooks';
import './settings_popover.css';

interface SettingsPopoverProps {
  anchor: HTMLElement;
  title: string;
  hint: string;
  /** Leave out while there is nothing to reset. */
  onReset?: () => void;
  onClose: (refocus: boolean) => void;
  children: ReactNode;
}

/** List of things to show, hide or reorder, opened from a button. */
export function SettingsPopover({ anchor, title, hint, onReset, onClose, children }: SettingsPopoverProps) {
  const { t } = useTranslation();
  const ref = useAnchoredPopover(anchor, onClose);
  const titleId = useId();

  return createPortal(
    <div ref={ref} className="settings-popover" role="dialog" aria-labelledby={titleId}>
      <div className="settings-popover__head">
        <span className="settings-popover__title" id={titleId}>{title}</span>
        {onReset && (
          <button type="button" className="settings-popover__reset" onClick={onReset}>
            {t('settingsPopover.reset')}
          </button>
        )}
      </div>
      <p className="settings-popover__hint">{hint}</p>
      {children}
    </div>,
    document.body,
  );
}
