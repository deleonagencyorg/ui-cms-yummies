import type { TFunction } from 'i18next'
import type { DeployGateReason, DeploymentState } from '@/actions/site-environments'

/** Human explanation of why a deploy is blocked (keys are the API's gate codes). */
export function deployGateMessage(t: TFunction, reason: DeployGateReason | string | undefined): string {
  switch (reason) {
    case 'no_preview_environment':
      return t('This site has no active preview environment. Ask an administrator to add one (e.g. Staging) so changes can be reviewed before production.')
    case 'no_successful_preview':
      return t('Deploy a preview environment and wait for it to finish before deploying production.')
    case 'preview_in_progress':
      return t('A preview build with the latest content is running. Review it when it finishes, then deploy production.')
    case 'content_changed_since_preview':
      return t('Content changed after the last successful preview build. Deploy a preview again and review it first.')
    case 'review_confirmation_required':
      return t('Confirm that you reviewed the changes on the preview environment.')
    case 'deploy_in_progress':
      return t('A deployment of this environment is already in progress.')
    case 'deploy_hook_not_configured':
      return t('This environment has no deploy hook configured.')
    case 'environment_inactive':
      return t('This environment is inactive.')
    case 'override_forbidden':
      return t('Only root users can override the review gate.')
    default:
      return reason ?? ''
  }
}

export const DEPLOYMENT_STATE_STYLES: Record<DeploymentState, string> = {
  triggered: 'bg-blue-100 text-blue-800',
  queued: 'bg-blue-100 text-blue-800',
  building: 'bg-amber-100 text-amber-800',
  ready: 'bg-green-100 text-green-800',
  error: 'bg-red-100 text-red-800',
  canceled: 'bg-gray-100 text-gray-800',
  unknown: 'bg-gray-100 text-gray-800',
}

export function deploymentStateLabel(t: TFunction, state: DeploymentState): string {
  switch (state) {
    case 'triggered':
      return t('Triggered')
    case 'queued':
      return t('Queued')
    case 'building':
      return t('Building')
    case 'ready':
      return t('Ready')
    case 'error':
      return t('Failed')
    case 'canceled':
      return t('Canceled')
    default:
      return t('Unknown')
  }
}
