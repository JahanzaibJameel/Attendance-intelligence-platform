import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  MinusCircle,
  XCircle,
} from 'lucide-react';

export type StatusBadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatusBadgeProps {
  children: React.ReactNode;
  tone?: StatusBadgeTone;
  icon?: 'auto' | 'none';
  className?: string;
}

const toneClasses: Record<StatusBadgeTone, string> = {
  success: 'bg-success-100 text-success-800 dark:bg-success-900/30 dark:text-success-300',
  warning: 'bg-warning-100 text-warning-800 dark:bg-warning-900/30 dark:text-warning-300',
  danger: 'bg-danger-100 text-danger-800 dark:bg-danger-900/30 dark:text-danger-300',
  info: 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300',
  neutral: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

const AutoIcon: React.FC<{ tone: StatusBadgeTone }> = ({ tone }) => {
  if (tone === 'success') return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
  if (tone === 'warning') return <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
  if (tone === 'danger') return <XCircle className="h-3.5 w-3.5" aria-hidden="true" />;
  if (tone === 'info') return <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />;
  return <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />;
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  children,
  tone = 'neutral',
  icon = 'auto',
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${toneClasses[tone]} ${className}`}
  >
    {icon === 'auto' && <AutoIcon tone={tone} />}
    <span>{children}</span>
  </span>
);
