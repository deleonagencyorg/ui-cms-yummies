import type { TFunction } from 'i18next';
import { PATH_MODULES } from '@/constants/siteModules';
import {
  ApiTokensIcon, BrandsIcon, CameraIcon, ContactIcon, DashboardIcon, DepartmentsIcon, DeployIcon, FooterIcon,
  FranchisesIcon, GalleryIcon, HealthIcon, HomeIcon, JobTitlesIcon, LanguagesIcon, MessagesIcon, MultimediaIcon,
  NavigationIcon, NewsIcon, PagesIcon, ProductCategoriesIcon, ProductsIcon, ProfilesIcon, PromotionsIcon,
  RecipesIcon, SitesIcon,
} from '@/shared/components/atoms/icons';
import type { RailSection } from '@/shared/components/organisms/rail';

/** Pages that show one site's content, so they need a site selected. */
const SITE_PATHS = new Set([...Object.keys(PATH_MODULES), '/multimedia', '/deployments']);

export function navigation(t: TFunction, hasSite: boolean): RailSection[] {
  const sections: RailSection[] = [
    {
      id: 'general',
      items: [
        { label: t('nav.home'), path: '/', icon: <HomeIcon /> },
        { label: t('nav.dashboard'), path: '/dashboard', icon: <DashboardIcon /> },
      ],
    },
    {
      id: 'catalog',
      label: t('Catalog'),
      items: [
        { label: t('nav.products'), path: '/products', icon: <ProductsIcon /> },
        { label: t('nav.productCategories'), path: '/product-categories', icon: <ProductCategoriesIcon /> },
        { label: t('nav.recipes'), path: '/recipes', icon: <RecipesIcon /> },
        { label: t('nav.news'), path: '/news', icon: <NewsIcon /> },
        { label: t('nav.brands'), path: '/brands', icon: <BrandsIcon /> },
      ],
    },
    {
      id: 'site-pages',
      label: t('Site pages'),
      items: [
        { label: t('Home page'), path: '/home-content', icon: <HomeIcon /> },
        { label: t('About us'), path: '/about-us', icon: <ProfilesIcon /> },
        { label: t('nav.pages'), path: '/pages', icon: <PagesIcon /> },
        { label: t('nav.health'), path: '/health', icon: <HealthIcon /> },
        { label: t('nav.descubrenos'), path: '/descubrenos', icon: <CameraIcon /> },
        { label: t('nav.gallery'), path: '/gallery', icon: <GalleryIcon /> },
        { label: t('nav.franchises'), path: '/franchises', icon: <FranchisesIcon /> },
        { label: t('nav.promotions'), path: '/promotions', icon: <PromotionsIcon /> },
        { label: t('Page not found'), path: '/not-found-page', icon: <PagesIcon /> },
      ],
    },
    {
      id: 'whole-site',
      label: t('Whole site'),
      items: [
        { label: t('nav.footer'), path: '/footer', icon: <FooterIcon /> },
        { label: t('nav.navigation'), path: '/navigation', icon: <NavigationIcon /> },
        { label: t('nav.socialMedia'), path: '/social-media', icon: <CameraIcon /> },
        { label: t('nav.topMessages'), path: '/top-messages', icon: <MessagesIcon /> },
        { label: t('nav.contact'), path: '/contact', icon: <ContactIcon /> },
        { label: t('Messages and forms'), path: '/messages', icon: <MessagesIcon /> },
        { label: t('nav.modals'), path: '/modals', icon: <MessagesIcon /> },
      ],
    },
    { id: 'files', label: t('Files'), items: [{ label: t('nav.multimedia'), path: '/multimedia', icon: <MultimediaIcon /> }] },
    { id: 'publish', label: t('Publish'), items: [{ label: t('Deployments'), path: '/deployments', icon: <DeployIcon /> }] },
    {
      id: 'administration',
      label: t('Administration'),
      items: [
        { label: t('nav.sites'), path: '/sites', icon: <SitesIcon /> },
        { label: t('nav.languages'), path: '/languages', icon: <LanguagesIcon /> },
        { label: t('nav.departments'), path: '/departments', icon: <DepartmentsIcon /> },
        { label: t('nav.profiles'), path: '/profiles', icon: <ProfilesIcon /> },
        { label: t('nav.jobTitles'), path: '/job-titles', icon: <JobTitlesIcon /> },
        { label: t('nav.apiTokens'), path: '/api-tokens', icon: <ApiTokensIcon /> },
      ],
    },
  ];

  if (hasSite) return sections;
  return sections.map((section) => ({
    ...section,
    items: section.items.map((item) => (SITE_PATHS.has(item.path) ? { ...item, locked: t('nav.selectSiteFirst') } : item)),
  }));
}
