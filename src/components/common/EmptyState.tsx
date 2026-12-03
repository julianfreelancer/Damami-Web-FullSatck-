import React from 'react';
import { Inbox } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface EmptyStateProps {
  message?: string;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ message, icon }) => {
  const { t } = useLanguage();
  return (
    <div className="py-12 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-6">
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        {icon || <Inbox size={24} />}
      </div>
      <p className="text-sm font-bold text-slate-600">{message || t.noData}</p>
    </div>
  );
};
