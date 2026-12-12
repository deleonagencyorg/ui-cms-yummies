// First, so the cascade layers are declared before any component stylesheet.
import '@/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext'
import { BrandingProvider } from '@/contexts/BrandingContext'
import { AuthProvider } from '@/contexts/AuthContext'
import { SiteProvider } from '@/contexts/SiteContext'
import { ContentDeployProvider } from '@/components/content-deploy'
import '@/i18n'
import App from '@/App.tsx'

const queryClient = new QueryClient()

// eslint-disable-next-line react-refresh/only-export-components
function ThemedToaster() {
  const { theme } = useTheme()
  return <Toaster position="top-right" richColors theme={theme} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <BrandingProvider>
          <AuthProvider>
            <SiteProvider>
              <ContentDeployProvider>
                <BrowserRouter>
                  <App />
                  <ThemedToaster />
                </BrowserRouter>
              </ContentDeployProvider>
            </SiteProvider>
          </AuthProvider>
        </BrandingProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
)
