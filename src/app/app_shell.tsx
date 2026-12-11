import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { preferencesActions } from '@/actions/preferences';
import BrandLogo from '@/components/BrandLogo';
import { PERMISSIONS } from '@/constants/permissions';
import { useAuth } from '@/contexts/AuthContext';
import { useBranding } from '@/contexts/BrandingContext';
import { useSite } from '@/contexts/SiteContext';
import { usePermission } from '@/queries/permissions';
import { useSites } from '@/queries/sites';
import { Button } from '@/shared/components/atoms/button';
import { LogoutIcon, ProfileIcon, SettingsIcon, SitesIcon } from '@/shared/components/atoms/icons';
import { NativeSelect } from '@/shared/components/atoms/native_select';
import { PageLoader } from '@/shared/components/atoms/spinner';
import { Tooltip } from '@/shared/components/atoms/tooltip';
import { DropdownDivider, DropdownItem } from '@/shared/components/molecules/dropdown';
import { ErrorBoundary } from '@/shared/components/organisms/error_boundary';
import { Rail } from '@/shared/components/organisms/rail';
import { AppLayout } from '@/shared/components/templates/app_layout';
import { usePreferencesSync, useUserPreference } from '@/shared/hooks';
import { isStringArray } from '@/shared/utils/ordering';
import { navigation } from './navigation';
import { useDisplayPreferencesSync } from './use_display_preferences';

const NO_ORDER: string[] = [];
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';

/** The frame around every page: navigation, site picker, user menu. */
export function AppShell() {
  const { user } = useAuth();
  const { ready, synced } = usePreferencesSync(user ? String(user.id) : undefined, preferencesActions);
  useDisplayPreferencesSync(synced);
  return ready ? <Shell /> : <PageLoader />;
}

function Shell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { name, logo, tag } = useBranding();
  const { allowed: canManageBranding } = usePermission(PERMISSIONS.MANAGE_BRANDING);
  const { selectedSiteId, setSelectedSiteId } = useSite();
  const { data: sitesData } = useSites({ page: 1, pageSize: 100 });
  const [collapsed, setCollapsed] = useUserPreference('nav.collapsed', false, isBoolean);
  const [order, setOrder] = useUserPreference('nav.order', NO_ORDER, isStringArray);

  const sites = sitesData?.data ?? [];
  const selectedSite = sites.find((site) => site.id === selectedSiteId);

  // The selected site was deleted, or this user can no longer see it.
  useEffect(() => {
    if (selectedSiteId && sitesData && !sitesData.data.some((site) => site.id === selectedSiteId)) {
      setSelectedSiteId(null);
    }
  }, [selectedSiteId, sitesData, setSelectedSiteId]);

  const sections = navigation(t, !!selectedSiteId);
  const activePath = sections
    .flatMap((section) => section.items)
    .find(({ path }) => pathname === path || (path !== '/' && pathname.startsWith(`${path}/`)))?.path;

  return (
    <AppLayout
      sidebarCollapsed={collapsed}
      title={selectedSite?.name || t('nav.selectSite')}
      sidebar={({ close }) => {
        const narrow = collapsed && !close;
        const go = (path: string) => {
          navigate(path);
          close?.();
        };
        return (
          <Rail
            brand={{ logo: <BrandLogo src={logo} />, name, tag, to: '/' }}
            sections={sections}
            activePath={activePath}
            user={{ name: user?.name ?? '', detail: user?.email }}
            collapsed={narrow}
            onCollapsedChange={close ? undefined : setCollapsed}
            order={order}
            onOrderChange={setOrder}
            onNavigate={close}
            header={
              sites.length > 0 &&
              (narrow ? (
                <Tooltip position="right" content={selectedSite?.name ?? t('nav.selectSite')}>
                  <Button
                    variant={selectedSite ? 'soft' : 'secondary'}
                    iconOnly
                    iconLeft={<SitesIcon />}
                    aria-label={t('nav.selectSite')}
                    onClick={() => setCollapsed(false)}
                  />
                </Tooltip>
              ) : (
                <NativeSelect
                  aria-label={t('nav.selectSite')}
                  value={selectedSiteId ?? ''}
                  onChange={(e) => setSelectedSiteId(e.target.value || null)}
                >
                  <option value="">{t('nav.noSiteSelected')}</option>
                  {sites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
                </NativeSelect>
              ))
            }
            menu={
              <>
                <DropdownItem icon={<ProfileIcon />} onClick={() => go('/profile')}>{t('menu.profile')}</DropdownItem>
                {canManageBranding && (
                  <DropdownItem icon={<SettingsIcon />} onClick={() => go('/settings')}>{t('menu.settings')}</DropdownItem>
                )}
                <DropdownItem
                  icon={<LogoutIcon />}
                  danger
                  onClick={() => {
                    logout();
                    go('/login');
                  }}
                >
                  {t('menu.logout')}
                </DropdownItem>
                <DropdownDivider />
              </>
            }
          />
        );
      }}
    >
      <ErrorBoundary resetKey={pathname}>
        <Outlet />
      </ErrorBoundary>
    </AppLayout>
  );
}
