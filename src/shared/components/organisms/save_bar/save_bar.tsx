import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/components/atoms/button';
import './save_bar.css';

interface SaveBarProps {
  /** Shown only while there is something to save. */
  dirty: boolean;
  saving?: boolean;
  onSave: () => void;
  onReset?: () => void;
}

export function SaveBar({ dirty, saving = false, onSave, onReset }: SaveBarProps) {
  const { t } = useTranslation();
  if (!dirty) return null;
  return (
    <div className="save-bar" role="status">
      <span className="save-bar__text">{t('saveBar.unsaved')}</span>
      {onReset && <Button variant="ghost" size="sm" disabled={saving} onClick={onReset}>{t('saveBar.reset')}</Button>}
      <Button size="sm" loading={saving} onClick={onSave}>{t('saveBar.save')}</Button>
    </div>
  );
}
