import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { MenuIcon } from '@/shared/components/atoms/icons';
import { useDialog, useMediaQuery } from '@/shared/hooks';
import './app_layout.css';

interface AppLayoutProps {
  /** `close` is there when the sidebar is in a drawer, on small screens. */
  sidebar: (drawer: { close?: () => void }) => ReactNode;
  sidebarCollapsed: boolean;
  title: ReactNode;
  /** At the right of the top bar. */
  actions?: ReactNode;
  children: ReactNode;
}

export function AppLayout({ sidebar, sidebarCollapsed, title, actions, children }: AppLayoutProps) {
  const { t } = useTranslation();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = () => setDrawerOpen(false);

  return (
    <div className={`app-layout${sidebarCollapsed ? ' app-layout--rail-collapsed' : ''}`}>
      {isDesktop && <div className="app-layout__sidebar">{sidebar({})}</div>}
      {!isDesktop && drawerOpen && (
        <Drawer label={t('layout.mainNavigation')} onClose={closeDrawer}>{sidebar({ close: closeDrawer })}</Drawer>
      )}

      <header className="app-layout__topbar">
        {!isDesktop && (
          <button type="button" className="app-layout__menu" onClick={() => setDrawerOpen(true)} aria-label={t('layout.toggleNavMenu')}>
            <MenuIcon />
          </button>
        )}
        <div className="app-layout__title">{title}</div>
        {actions && <div className="app-layout__actions">{actions}</div>}
      </header>

      <main className="app-layout__main">{children}</main>
    </div>
  );
}

function Drawer({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return createPortal(
    <div
      className="app-layout__overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={ref} className="app-layout__drawer" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
