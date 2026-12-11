import type { ComponentProps, ReactNode } from 'react';
import { PageHeader } from '@/shared/components/molecules/page_header';

interface ListPageProps extends ComponentProps<typeof PageHeader> {
  /** The table, then the dialogs it opens. */
  children: ReactNode;
}

/** A page whose content is one table. */
export function ListPage({ children, ...header }: ListPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader {...header} />
      {children}
    </div>
  );
}
