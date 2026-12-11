import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTranslation } from 'react-i18next';
import { GripIcon } from '@/shared/components/atoms/icons';
import { SettingsPopover } from '@/shared/components/molecules/settings_popover';
import { Toggle } from '@/shared/components/atoms/toggle';
import { REORDER_TRANSITION } from '@/shared/utils/reorder_motion';

interface ColumnItem {
  key: string;
  label: string;
  visible: boolean;
}

interface ColumnSettingsProps {
  anchor: HTMLElement;
  items: ColumnItem[];
  onReorder: (keys: string[]) => void;
  onToggle: (key: string) => void;
  onReset?: () => void;
  onClose: (refocus: boolean) => void;
}

/** Shows, hides and reorders the columns of a table. Changes apply at once. */
export function ColumnSettings({ anchor, items, onReorder, onToggle, onReset, onClose }: ColumnSettingsProps) {
  const { t } = useTranslation();
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const keys = items.map((item) => item.key);
  const visibleCount = items.filter((item) => item.visible).length;

  return (
    <SettingsPopover
      anchor={anchor}
      title={t('dataTable.columns')}
      hint={t('dataTable.columnsHint')}
      onReset={onReset}
      onClose={onClose}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        onDragEnd={({ active, over }) => {
          if (!over || active.id === over.id) return;
          onReorder(arrayMove(keys, keys.indexOf(String(active.id)), keys.indexOf(String(over.id))));
        }}
      >
        <SortableContext items={keys} strategy={verticalListSortingStrategy}>
          <div>
            {items.map((item) => (
              <ColumnRow
                key={item.key}
                item={item}
                locked={item.visible && visibleCount === 1}
                onToggle={() => onToggle(item.key)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </SettingsPopover>
  );
}

function ColumnRow({ item, locked, onToggle }: { item: ColumnItem; locked: boolean; onToggle: () => void }) {
  const { t } = useTranslation();
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } =
    useSortable({ id: item.key, transition: REORDER_TRANSITION });

  return (
    <div
      ref={setNodeRef}
      className={`settings-popover__row${isDragging ? ' settings-popover__row--dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="settings-popover__grip"
        {...attributes}
        {...listeners}
        aria-label={t('dataTable.moveColumn', { name: item.label })}
      >
        <GripIcon />
      </button>
      <span className="settings-popover__name">{item.label}</span>
      <Toggle
        size="sm"
        checked={item.visible}
        disabled={locked}
        onChange={onToggle}
        ariaLabel={t('dataTable.showColumn', { name: item.label })}
      />
    </div>
  );
}
