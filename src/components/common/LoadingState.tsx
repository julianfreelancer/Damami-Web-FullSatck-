import React from 'react';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

export const LoadingState: React.FC<{ message?: string }> = ({ message }) => {
  const { t } = useLanguage();
  return (
    <div className="py-16 text-center">
      <Loader2 className="mx-auto h-8 w-8 animate-spin text-teal-600" />
      <p className="mt-3 text-sm font-bold text-slate-500">{message || t.loading}</p>
    </div>
  );
};
