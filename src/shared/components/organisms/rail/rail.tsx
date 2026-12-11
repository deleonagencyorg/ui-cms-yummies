import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/shared/components/atoms/avatar';
import { ChevronLeftIcon, CloseIcon, GripIcon, LockIcon, MoreIcon, RestoreIcon, SearchIcon } from '@/shared/components/atoms/icons';
import { Tooltip } from '@/shared/components/atoms/tooltip';
import { Dropdown, DropdownItem } from '@/shared/components/molecules/dropdown';
import { replaceOrder, sortBySaved } from '@/shared/utils/ordering';
import { drawIcon, prefersReducedMotion } from './rail_icon_draw';
import { RailReorder, RailSortableItem, RailSortableList } from './rail_sortable';
import './rail.css';

export interface RailItem {
  path: string;
  label: string;
  icon: ReactNode;
  /** Why the page cannot be opened now. Shown with a lock. */
  locked?: string;
}

export interface RailSection {
  id: string;
  label?: string;
  items: RailItem[];
}

interface RailProps {
  brand: { logo: string; name: string; tag?: string; to: string };
  sections: RailSection[];
  /** Path of the open page's item. */
  activePath?: string;
  /** Above the search, such as a site picker. */
  header?: ReactNode;
  user: { name: string; detail?: string };
  /** DropdownItems of the user menu. */
  menu: ReactNode;
  collapsed?: boolean;
  /** Leave it out where the rail cannot collapse, such as in a drawer. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Paths in the order the user chose, or an empty list. */
  order: string[];
  onOrderChange: (order: string[] | null) => void;
  /** After a page is chosen. */
  onNavigate?: () => void;
}

/** Ignores case and accents: "pagina" finds "Página". */
const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

/** The app's main navigation. */
export function Rail({
  brand,
  sections,
  activePath,
  header,
  user,
  menu,
  collapsed = false,
  onCollapsedChange,
  order,
  onOrderChange,
  onNavigate,
}: RailProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [reordering, setReordering] = useState(false);
  const [moving, setMoving] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const search = normalize(query);
  const visible = sections
    .map((section) => ({
      ...section,
      items: sortBySaved(section.items, (item) => item.path, order).filter(
        (item) => !search || normalize(`${section.label ?? ''} ${item.label}`).includes(search),
      ),
    }))
    .filter((section) => section.items.length > 0);
  const shown = visible.flatMap((section) => section.items.map((item) => item.path)).join('|');

  // Slides the highlight to the open page's row. Measured, so it stays right
  // however the list is filtered or ordered.
  useLayoutEffect(() => {
    const nav = navRef.current;
    const indicator = indicatorRef.current;
    if (!nav || !indicator) return;
    const row = nav.querySelector<HTMLElement>('[data-nav-active="true"]');
    indicator.classList.toggle('rail__indicator--ready', !!row && !moving);
    if (!row) return;
    const box = row.getBoundingClientRect();
    indicator.style.height = `${box.height}px`;
    indicator.style.transform = `translateY(${box.top - nav.getBoundingClientRect().top + nav.scrollTop}px)`;
  }, [activePath, shown, collapsed, moving]);

  // The open page may be below the fold, for example after a refresh.
  useEffect(() => {
    navRef.current?.querySelector('[data-nav-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [activePath]);

  // "/" goes to the search.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      const input = searchRef.current;
      if (!input || collapsed || document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      input.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [collapsed]);

  useEffect(() => {
    if (!reordering) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) setReordering(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement | null)?.closest('.rail__nav, .rail__done')) setReordering(false);
    };
    // Dropping a row ends in a click on its link. dnd-kit hides that click from
    // React, so it has to be cancelled before the browser follows the link.
    const onClick = (e: globalThis.MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest('.rail__nav a')) e.preventDefault();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('click', onClick, true);
    };
  }, [reordering]);

  const startReordering = () => {
    setQuery('');
    onCollapsedChange?.(false);
    setReordering(true);
  };

  const redraw = (e: MouseEvent<HTMLElement>) => {
    const svg = e.currentTarget.querySelector<SVGSVGElement>('.rail__item-icon svg');
    if (svg && !reordering && !prefersReducedMotion()) drawIcon(svg);
  };

  const allPaths = sections.flatMap((section) => section.items.map((item) => item.path));

  const renderItem = (item: RailItem) => {
    const active = item.path === activePath;
    const content = (
      <>
        <span className="rail__item-icon">{item.icon}</span>
        <span className="rail__item-label">{item.label}</span>
      </>
    );
    return (
      <Tooltip className="rail__item-tooltip" position="right" content={item.locked ? `${item.label}: ${item.locked}` : item.label} disabled={!collapsed}>
        {item.locked ? (
          <span role="link" aria-disabled="true" className="rail__item rail__item--locked" title={collapsed ? undefined : item.locked}>
            {content}
            <LockIcon className="rail__item-lock" />
          </span>
        ) : (
          <Link
            to={item.path}
            draggable={false}
            className={`rail__item${active ? ' rail__item--active' : ''}`}
            data-nav-active={active ? 'true' : undefined}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
            onMouseEnter={active ? undefined : redraw}
          >
            {content}
          </Link>
        )}
      </Tooltip>
    );
  };

  return (
    <nav
      className={['rail', collapsed && 'rail--collapsed', reordering && 'rail--reordering'].filter(Boolean).join(' ')}
      aria-label={t('layout.mainNavigation')}
    >
      <Link to={brand.to} className="rail__brand" onClick={onNavigate}>
        <span className="rail__brand-mark">
          <img src={brand.logo} alt="" className="rail__brand-logo" />
        </span>
        <span className="rail__brand-name">
          {brand.name}
          {brand.tag && <span className="rail__brand-tag">{brand.tag}</span>}
        </span>
      </Link>

      {onCollapsedChange && (
        <button
          type="button"
          className="rail__collapse"
          onClick={() => onCollapsedChange(!collapsed)}
          aria-label={collapsed ? t('rail.expand') : t('rail.collapse')}
          aria-expanded={!collapsed}
        >
          <ChevronLeftIcon className="rail__collapse-icon" />
        </button>
      )}

      {reordering && (
        <button type="button" className="rail__done" onClick={() => setReordering(false)}>
          {t('rail.done')}
        </button>
      )}

      {header && <div className="rail__header">{header}</div>}

      <div
        className={`rail__search${query ? ' rail__search--filled' : ''}`}
        onClick={collapsed ? () => onCollapsedChange?.(false) : undefined}
      >
        <SearchIcon className="rail__search-icon" />
        <input
          ref={searchRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setQuery('');
          }}
          placeholder={t('rail.searchPlaceholder')}
          aria-label={t('rail.searchPlaceholder')}
          autoComplete="off"
          spellCheck={false}
          tabIndex={collapsed ? -1 : 0}
        />
        {query && (
          <button type="button" className="rail__search-clear" onClick={() => setQuery('')} aria-label={t('rail.clearSearch')}>
            <CloseIcon />
          </button>
        )}
        <kbd className="rail__search-kbd" aria-hidden="true">/</kbd>
      </div>

      <div className="rail__nav" ref={navRef}>
        <span ref={indicatorRef} className="rail__indicator" aria-hidden="true" />
        <RailReorder
          reordering={reordering}
          onStart={() => setReordering(true)}
          onMovingChange={setMoving}
          onReorder={(paths) => onOrderChange(replaceOrder(order, allPaths, paths))}
        >
          {visible.map((section) => (
            <div key={section.id} className="rail__section">
              {section.label && <span className="rail__section-label">{section.label}</span>}
              <RailSortableList items={section.items.map((item) => item.path)}>
                {section.items.map((item) => (
                  // A filtered or collapsed list has no room to drag in.
                  <RailSortableItem key={item.path} id={item.path} disabled={collapsed || !!search}>
                    {renderItem(item)}
                  </RailSortableItem>
                ))}
              </RailSortableList>
            </div>
          ))}
        </RailReorder>
        {visible.length === 0 && <p className="rail__empty">{t('rail.noResults')}</p>}
      </div>

      <div className="rail__footer">
        <div className="rail__profile">
          {!collapsed && (
            <>
              <Avatar name={user.name} />
              <span className="rail__profile-info">
                <span className="rail__profile-name">{user.name}</span>
                {user.detail && <span className="rail__profile-role">{user.detail}</span>}
              </span>
            </>
          )}
          <Dropdown
            align={collapsed ? 'left' : 'right'}
            upward
            className="rail__profile-menu"
            trigger={
              <span className={collapsed ? undefined : 'rail__profile-more'} role="img" aria-label={t('rail.userMenu')}>
                {collapsed ? <Avatar name={user.name} /> : <MoreIcon />}
              </span>
            }
          >
            {menu}
            <DropdownItem icon={<GripIcon />} onClick={startReordering}>{t('rail.reorder')}</DropdownItem>
            {order.length > 0 && (
              <DropdownItem icon={<RestoreIcon />} onClick={() => onOrderChange(null)}>{t('rail.resetOrder')}</DropdownItem>
            )}
          </Dropdown>
        </div>
      </div>
    </nav>
  );
}
