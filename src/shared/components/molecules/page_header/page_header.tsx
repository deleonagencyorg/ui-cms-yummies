import type { ReactNode } from 'react';
import './page_header.css';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Breadcrumbs, or the section the page belongs to. */
  eyebrow?: ReactNode;
  /** The page's main action. */
  actions?: ReactNode;
}

export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        {eyebrow && <div className="page-header__eyebrow">{eyebrow}</div>}
        <h1 className="page-header__title">{title}</h1>
        {description && <div className="page-header__description">{description}</div>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}
