import React from 'react';
import { useNavigate } from '@/lib/router';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';

export const AccessDeniedPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="py-16 text-center space-y-6 max-w-md mx-auto">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-rose-100 text-rose-600 shadow-md">
        <ShieldAlert size={40} />
      </div>

      <div>
        <h2 className="text-2xl font-black text-slate-900">{t.accessDenied}</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.accessDeniedDesc}</p>
      </div>

      <button
        onClick={() => navigate('/admin/dashboard')}
        className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-800"
      >
        <ArrowLeft size={16} />
        {t.backToDashboard}
      </button>
    </div>
  );
};
