import { useTranslation } from 'react-i18next'
import { ACTIVE_DEPLOYMENT_STATES, type DeploymentState } from '@/actions/site-environments'
import { DEPLOYMENT_STATE_VARIANTS, deploymentStateLabel } from '@/constants/deployGate'
import { Badge } from '@/shared/components/atoms/badge'

export function StateBadge({ state }: { state: DeploymentState }) {
  const { t } = useTranslation()
  return (
    <Badge
      size="sm"
      variant={DEPLOYMENT_STATE_VARIANTS[state]}
      className={ACTIVE_DEPLOYMENT_STATES.includes(state) ? 'motion-safe:animate-pulse' : ''}
    >
      {deploymentStateLabel(t, state)}
    </Badge>
  )
}
