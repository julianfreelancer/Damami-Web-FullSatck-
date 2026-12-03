import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry }) => {
  const { t } = useLanguage();
  return (
    <div className="py-12 text-center rounded-2xl border border-rose-100 bg-rose-50/50 p-6">
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-rose-100 text-rose-600">
        <AlertCircle size={24} />
      </div>
      <p className="text-sm font-bold text-rose-800">{message || t.errorOccurred}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700"
        >
          <RefreshCw size={14} />
          {t.tryAgain}
        </button>
      )}
    </div>
  );
};
