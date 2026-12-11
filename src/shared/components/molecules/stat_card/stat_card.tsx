import type { ReactNode } from 'react';
import { Skeleton } from '@/shared/components/atoms/skeleton';
import './stat_card.css';

interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
  icon?: ReactNode;
  loading?: boolean;
}

export function StatCard({ label, value, detail, icon, loading = false }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        {icon && <span className="stat-card__icon" aria-hidden="true">{icon}</span>}
      </div>
      {loading ? <Skeleton width={64} height={30} variant="rectangular" /> : <span className="stat-card__value">{value}</span>}
      {detail && <span className="stat-card__detail">{detail}</span>}
    </div>
  );
}
