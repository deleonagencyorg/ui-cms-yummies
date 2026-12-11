import { useState, type ReactNode } from 'react';
import {
  DndContext,
  KeyboardCode,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type CollisionDetection,
} from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { REORDER_MS, REORDER_TRANSITION } from '@/shared/utils/reorder_motion';

/** Holding a row this long starts the reorder mode, as on a phone's home screen. */
const LONG_PRESS = { delay: 480, tolerance: 8 };

/** A row only trades places with the rows of its own list. */
const withinOwnList: CollisionDetection = (args) => {
  const list = args.active.data.current?.sortable?.containerId;
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (c) => c.data.current?.sortable?.containerId === list,
    ),
  });
};

interface RailReorderProps {
  reordering: boolean;
  onStart: () => void;
  /** True from the moment a row is lifted until it has settled. */
  onMovingChange: (moving: boolean) => void;
  onReorder: (keys: string[]) => void;
  children: ReactNode;
}

export function RailReorder({ reordering, onStart, onMovingChange, onReorder, children }: RailReorderProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: reordering ? { distance: 3 } : LONG_PRESS,
    }),
    // Outside the reorder mode Enter and Space keep opening the page.
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: {
        start: reordering ? [KeyboardCode.Space, KeyboardCode.Enter] : [],
        cancel: [KeyboardCode.Esc],
        end: [KeyboardCode.Space, KeyboardCode.Enter],
      },
    }),
  );

  const settle = () => window.setTimeout(() => onMovingChange(false), REORDER_MS + 40);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={withinOwnList}
      modifiers={[restrictToVerticalAxis]}
      onDragStart={() => {
        onStart();
        onMovingChange(true);
      }}
      onDragCancel={settle}
      onDragEnd={({ active, over }) => {
        settle();
        const keys: string[] = active.data.current?.sortable?.items ?? [];
        if (!over || active.id === over.id) return;
        onReorder(arrayMove(keys, keys.indexOf(String(active.id)), keys.indexOf(String(over.id))));
      }}
    >
      {children}
    </DndContext>
  );
}

export function RailSortableList({ items, children }: { items: string[]; children: ReactNode }) {
  return (
    <SortableContext items={items} strategy={verticalListSortingStrategy}>
      {children}
    </SortableContext>
  );
}

interface RailSortableItemProps {
  id: string;
  disabled: boolean;
  className?: string;
  children: ReactNode;
}

export function RailSortableItem({ id, disabled, className = '', children }: RailSortableItemProps) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id,
    disabled,
    transition: REORDER_TRANSITION,
  });
  // Neighbours must not shake in step.
  const [offset] = useState(() => `${-(id.length % 5) * 0.06}s`);

  return (
    <div
      ref={setNodeRef}
      className={`rail__sortable ${isDragging ? 'rail__sortable--dragging' : ''} ${className}`}
      style={
        {
          transform: CSS.Translate.toString(transform),
          transition,
          '--jiggle-offset': offset,
        } as React.CSSProperties
      }
      {...listeners}
    >
      {children}
    </div>
  );
}
