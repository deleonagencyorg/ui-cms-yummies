import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

/**
 * Atomic design: a component may only use the tiers below its own, and shared
 * code knows nothing about the CMS around it.
 */
const APP = {
  group: ['@/pages/*', '@/components/*', '@/queries/*', '@/mutations/*', '@/actions/*', '@/contexts/*'],
  message: 'src/shared cannot depend on the app. Pass it in as a prop.',
}
const above = (...tiers) => ({
  group: tiers.map((tier) => `@/shared/components/${tier}/*`),
  message: 'A component may only import from the tiers below its own.',
})
const tierRule = (files, ...patterns) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: [APP, ...patterns] }] },
})

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
  tierRule(['src/shared/**/*.{ts,tsx}']),
  tierRule(['src/shared/components/atoms/**/*.{ts,tsx}'], above('molecules', 'organisms', 'templates')),
  tierRule(['src/shared/components/molecules/**/*.{ts,tsx}'], above('organisms', 'templates')),
  tierRule(['src/shared/components/organisms/**/*.{ts,tsx}'], above('templates')),
])
