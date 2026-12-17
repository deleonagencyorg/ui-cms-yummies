export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:9015/v1'

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    ME: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  PREFERENCES: {
    BASE: '/users/me/preferences',
    BY_KEY: (key: string) => `/users/me/preferences/${key}`,
  },
  ROOT: {
    CREATE_USER: '/root/create-user',
  },
  MULTIMEDIA: {
    BASE: '/multimedia',
    BY_ID: (id: string) => `/multimedia/${id}`,
    MOVE: (id: string) => `/multimedia/${id}/move`,
  },
  FOLDERS: {
    BASE: '/folders',
    BY_ID: (id: string) => `/folders/${id}`,
    MOVE: (id: string) => `/folders/${id}/move`,
    CONTENTS: '/folders/contents',
    CONTENTS_BY_ID: (id: string) => `/folders/${id}/contents`,
  },
  APPLICATIONS: {
    BASE: '/applications',
    BY_ID: (id: number) => `/applications/${id}`,
  },
  ACTIONS: {
    BASE: '/actions',
    BY_ID: (id: number) => `/actions/${id}`,
  },
  PERMISSIONS: {
    BASE: '/permissions',
    BY_ID: (id: number) => `/permissions/${id}`,
  },
  USER_PERMISSIONS: {
    BASE: '/user-permissions',
    MY_PERMISSIONS: '/user-permissions/me',
    MANAGE: '/user-permissions/manage',
    BY_ID: (id: number) => `/user-permissions/${id}`,
  },
  DASHBOARD: '/dashboard',
  SITES: {
    BASE: '/sites',
    BY_ID: (id: string) => `/sites/${id}`,
  },
  SITE_ENVIRONMENTS: {
    BASE: (siteId: string) => `/sites/${siteId}/environments`,
    BY_ID: (siteId: string, envId: string) => `/sites/${siteId}/environments/${envId}`,
    DEPLOY_CHECK: (siteId: string, envId: string) => `/sites/${siteId}/environments/${envId}/deploy-check`,
    DEPLOY: (siteId: string, envId: string) => `/sites/${siteId}/environments/${envId}/deploy`,
  },
  VERCEL_SETTINGS: '/vercel-settings',
  BRANDING: '/branding',
  SITE_DEPLOYMENTS: {
    BASE: (siteId: string) => `/sites/${siteId}/deployments`,
  },
  SITE_CONTENT: {
    PER_ENVIRONMENT: (siteId: string) => `/sites/${siteId}/content/per-environment`,
    STATUS: (siteId: string) => `/sites/${siteId}/content/status`,
    CHANGES: (siteId: string) => `/sites/${siteId}/content/changes`,
    VERSIONS: (siteId: string) => `/sites/${siteId}/content/versions`,
    DIFF: (siteId: string) => `/sites/${siteId}/content/diff`,
    RESTORE: (siteId: string) => `/sites/${siteId}/content/restore`,
    DEPLOY: (siteId: string) => `/sites/${siteId}/content/deploy`,
    REMOVE: (siteId: string) => `/sites/${siteId}/content/remove`,
  },
  LANGUAGES: {
    BASE: '/languages',
    BY_CODE: (code: string) => `/languages/${code}`,
  },
  PAGES: {
    BASE: '/pages',
    BY_ID: (id: string) => `/pages/${id}`,
  },
  DEPARTMENTS: {
    BASE: '/departments',
    BY_ID: (id: string) => `/departments/${id}`,
  },
  PROFILES: {
    BASE: '/profiles',
    BY_ID: (id: string) => `/profiles/${id}`,
  },
  JOB_TITLES: {
    BASE: '/job-titles',
    BY_ID: (id: string) => `/job-titles/${id}`,
  },
  BRANDS: {
    BASE: '/brands',
    BY_ID: (id: string) => `/brands/${id}`,
  },
  PRODUCTS: {
    BASE: '/products',
    BY_ID: (id: string) => `/products/${id}`,
  },
  RECIPES: {
    BASE: '/recipes',
    BY_ID: (id: string) => `/recipes/${id}`,
  },
  NEWS: {
    BASE: '/news',
    BY_ID: (id: string) => `/news/${id}`,
  },
  HEALTH: {
    BASE: '/health',
    BY_ID: (id: string) => `/health/${id}`,
  },
  DESCUBRENOS: {
    BASE: '/descubrenos',
    BY_ID: (id: string) => `/descubrenos/${id}`,
  },
  CONTACT: {
    BASE: '/contact',
    BY_ID: (id: string) => `/contact/${id}`,
  },
  FOOTER: {
    BASE: '/footer',
    BY_ID: (id: string) => `/footer/${id}`,
  },
  TOP_MESSAGES: {
    BASE: '/top-messages',
    BY_ID: (id: string) => `/top-messages/${id}`,
  },
  NAVIGATION: {
    BASE: '/navigation',
    BY_ID: (id: string) => `/navigation/${id}`,
    BY_LANGUAGE: (languageCode: string) => `/navigation/language/${languageCode}`,
  },
  SOCIAL_MEDIA: {
    BASE: '/social-media',
    BY_ID: (id: string) => `/social-media/${id}`,
    BY_LANGUAGE: (languageCode: string) => `/social-media/language/${languageCode}`,
  },
  GALLERY: {
    BASE: '/gallery',
    BY_ID: (id: string) => `/gallery/${id}`,
  },
  MODALS: {
    BASE: '/modals',
    BY_ID: (id: string) => `/modals/${id}`,
    BY_LANGUAGE: (languageCode: string) => `/modals/language/${languageCode}`,
  },
  SECTION_LISTS: {
    FOOTER_LINKS: '/footer-links',
    DELIVERY_APPS: '/delivery-apps',
    HEALTH_ICONS: '/health-icons',
    HOME_VIDEOS: '/home-videos',
    ABOUT_TIMELINE: '/about-timeline',
    NEW_PRODUCT_CHIPS: '/new-product-chips',
    BRAND_MARKETING_VISUALS: '/brand-marketing-visuals',
  },
  SECTION_PICKS: '/section-picks',
  SITE_TEXTS: {
    BASE: '/site-texts',
    BY_ID: (id: string) => `/site-texts/${id}`,
    BY_LANGUAGE: (languageCode: string) => `/site-texts/language/${languageCode}`,
  },
  FRANCHISES: {
    BASE: '/franchises',
    BY_ID: (id: string) => `/franchises/${id}`,
    BY_LANGUAGE: (languageCode: string) => `/franchises/language/${languageCode}`,
  },
  PROMOTIONS: {
    BASE: '/promotions',
    PAGE: '/promotions/page',
    BY_ID: (id: string) => `/promotions/${id}`,
  },
  PRODUCT_CATEGORIES: {
    BASE: '/product-categories',
    BY_ID: (id: string) => `/product-categories/${id}`,
    BY_LANGUAGE: (languageCode: string) => `/product-categories/language/${languageCode}`,
  },
  API_TOKENS: {
    BASE: '/api-tokens',
    BY_ID: (id: string) => `/api-tokens/${id}`,
    REVOKE: (id: string) => `/api-tokens/${id}/revoke`,
  },
} as const

export const TOKEN_STORAGE_KEY = 'access_token'
export const REFRESH_TOKEN_STORAGE_KEY = 'refresh_token'
