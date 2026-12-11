import { type ReactNode, type ReactElement, Children, isValidElement } from 'react';
import { useTranslation } from 'react-i18next';
import './breadcrumbs.css';

/* ── BreadcrumbItem ── */

interface BreadcrumbItemProps {
  href?: string;
  onClick?: () => void;
  active?: boolean;
  children: ReactNode;
}

export function BreadcrumbItem({
  href,
  onClick,
  active = false,
  children,
}: BreadcrumbItemProps) {
  if (active || (!href && !onClick)) {
    return (
      <span
        className="breadcrumbs__text breadcrumbs__text--active"
        aria-current={active ? 'page' : undefined}
      >
        {children}
      </span>
    );
  }

  if (href) {
    return (
      <a className="breadcrumbs__link" href={href} onClick={onClick}>
        {children}
      </a>
    );
  }

  return (
    <button
      className="breadcrumbs__button"
      type="button"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/* ── Breadcrumbs ── */

interface BreadcrumbsProps {
  children: ReactNode;
  separator?: ReactNode;
  className?: string;
}

export function Breadcrumbs({
  children,
  separator = '/',
  className = '',
}: BreadcrumbsProps) {
  const { t } = useTranslation();
  const items: ReactElement<BreadcrumbItemProps>[] = [];
  Children.forEach(children, (child) => {
    if (isValidElement<BreadcrumbItemProps>(child)) {
      items.push(child);
    }
  });

  const classes = ['breadcrumbs', className].filter(Boolean).join(' ');

  return (
    <nav className={classes} aria-label={t('breadcrumbs.ariaLabel')}>
      <ol className="breadcrumbs__list">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={index} className="breadcrumbs__item">
              {item}
              {!isLast && (
                <span className="breadcrumbs__separator" aria-hidden="true">
                  {separator}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
