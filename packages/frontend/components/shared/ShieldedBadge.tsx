import { Lock } from 'lucide-react';

interface ShieldedBadgeProps {
  label?: string;
  className?: string;
}

export function ShieldedBadge({ label = 'Private', className = '' }: ShieldedBadgeProps) {
  return (
    <span className={`shielded-tag ${className}`}>
      <Lock className="w-3 h-3" />
      <span>{label}</span>
    </span>
  );
}
