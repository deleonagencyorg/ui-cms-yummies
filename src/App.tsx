import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import RequireSite from '@/components/RequireSite'
import { AppShell } from '@/app/app_shell'
import { PageLoader } from '@/shared/components/atoms/spinner'

// Public pages
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import ForgotPassword from '@/pages/ForgotPassword'
import ResetPassword from '@/pages/ResetPassword'

// Protected pages
import Dashboard from '@/pages/Dashboard'
import Profile from '@/pages/Profile'
import Settings from '@/pages/Settings'
import Languages from '@/pages/Languages'
import Departments from '@/pages/Departments'
import Profiles from '@/pages/Profiles'
import JobTitles from '@/pages/JobTitles'
import Brands from '@/pages/Brands'
import Products from '@/pages/Products'
import Recipes from '@/pages/Recipes'
import TopMessages from '@/pages/TopMessages'
import News from '@/pages/News'
import Multimedia from '@/pages/Multimedia'
import Sites from '@/pages/Sites'
import Deployments from '@/pages/Deployments'
import Pages from '@/pages/Pages'
import ChangePassword from '@/pages/ChangePassword'
import Health from './pages/Health'
import Descubrenos from './pages/Descubrenos'
import Contact from './pages/Contact'
import Footer from './pages/Footer'
import ApiTokens from './pages/ApiTokens'
import Navigation from './pages/Navigation'
import SocialMedia from './pages/SocialMedia'
import Modals from './pages/Modals'
import HomeContent from './pages/HomeContent'
import AboutUs from './pages/AboutUs'
import Messages from './pages/Messages'
import NotFoundTexts from './pages/NotFoundTexts'
import Franchises from './pages/Franchises'
import Promotions from './pages/Promotions'
import ProductCategories from './pages/ProductCategories'
import Gallery from './pages/Gallery'

// Every shared component and state on one page. Not in production builds.
const UiPreview = import.meta.env.DEV ? lazy(() => import('@/dev/ui_preview')) : null

function App() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return <PageLoader />
  }

  return (
    <Routes>
      {UiPreview && <Route path="/__ui" element={<Suspense><UiPreview /></Suspense>} />}

      {/* Public routes */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/forgot-password"
        element={isAuthenticated ? <Navigate to="/" replace /> : <ForgotPassword />}
      />
      <Route
        path="/reset-password"
        element={isAuthenticated ? <Navigate to="/" replace /> : <ResetPassword />}
      />

      {/* Protected routes */}
      <Route
        path="/change-password"
        element={
          <ProtectedRoute skipPasswordCheck>
            <ChangePassword />
          </ProtectedRoute>
        }
      />
      {/* Pages inside the app frame, which stays mounted between them */}
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Home />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/languages" element={<Languages />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/departments" element={<Departments />} />
        <Route path="/profiles" element={<Profiles />} />
        <Route path="/job-titles" element={<JobTitles />} />
        <Route path="/brands" element={<Brands />} />
        <Route path="/products" element={<RequireSite modules={['products']}><Products /></RequireSite>} />
        <Route path="/recipes" element={<RequireSite modules={['recipes']}><Recipes /></RequireSite>} />
        <Route path="/top-messages" element={<RequireSite modules={['top_messages']}><TopMessages /></RequireSite>} />
        <Route path="/multimedia" element={<RequireSite><Multimedia /></RequireSite>} />
        <Route path="/multimedia/folder/:folderId" element={<RequireSite><Multimedia /></RequireSite>} />
        <Route path="/sites" element={<Sites />} />
        <Route path="/deployments" element={<RequireSite><Deployments /></RequireSite>} />
        <Route path="/pages" element={<RequireSite modules={['pages']}><Pages /></RequireSite>} />
        <Route path="/news" element={<RequireSite modules={['news']}><News /></RequireSite>} />
        <Route path="/health" element={<RequireSite modules={['health']}><Health /></RequireSite>} />
        <Route path="/descubrenos" element={<RequireSite modules={['descubrenos']}><Descubrenos /></RequireSite>} />
        <Route path="/contact" element={<RequireSite modules={['contact']}><Contact /></RequireSite>} />
        <Route path="/footer" element={<RequireSite modules={['footer']}><Footer /></RequireSite>} />
        <Route path="/api-tokens" element={<ApiTokens />} />
        <Route path="/navigation" element={<RequireSite modules={['navigation']}><Navigation /></RequireSite>} />
        <Route path="/social-media" element={<RequireSite modules={['social_media']}><SocialMedia /></RequireSite>} />
        <Route path="/modals" element={<RequireSite modules={['modals']}><Modals /></RequireSite>} />
        <Route path="/home-content" element={<RequireSite modules={['home']}><HomeContent /></RequireSite>} />
        <Route path="/about-us" element={<RequireSite modules={['about_us']}><AboutUs /></RequireSite>} />
        <Route path="/messages" element={<RequireSite modules={['messages']}><Messages /></RequireSite>} />
        <Route path="/not-found-page" element={<RequireSite modules={['not_found']}><NotFoundTexts /></RequireSite>} />
        <Route path="/franchises" element={<RequireSite modules={['franchises']}><Franchises /></RequireSite>} />
        <Route path="/promotions" element={<RequireSite modules={['promotions']}><Promotions /></RequireSite>} />
        <Route path="/product-categories" element={<RequireSite modules={['product_categories']}><ProductCategories /></RequireSite>} />
        <Route path="/gallery" element={<RequireSite modules={['gallery']}><Gallery /></RequireSite>} />
      </Route>

      <Route path="/site-settings" element={<Navigate to="/footer" replace />} />
      <Route path="/content-lists" element={<Navigate to="/" replace />} />
      {/* Catch all - redirect based on auth state */}
      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />}
      />
    </Routes>
  )
}

export default App
