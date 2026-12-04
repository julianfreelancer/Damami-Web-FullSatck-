import React from 'react';
import { NavLink, useNavigate } from '@/lib/router';
import { Languages, LogOut, LogIn, LayoutDashboard, Download, SearchCheck } from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { isAnyAdminRole } from '../../permissions/permissions.constants';
import { getDashboardPathForRole } from '../../routes/RoleProtectedRoute';

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const isDashboardRole = isAnyAdminRole(role);
  const roleLabel =
    role === 'SUPERADMIN'
      ? t.roleSuperAdmin
      : role === 'TEHSIL_ADMIN'
        ? t.roleTehsilAdmin
        : role === 'DISTRICT_ADMIN'
          ? t.roleDistrictAdmin
          : t.roleAdmin;

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'You will be logged out from your account.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Logout',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      focusCancel: true,
    });

    if (result.isConfirmed) {
      try {
        await logout();

        await Swal.fire({
          title: 'Logged out!',
          text: 'You have been successfully logged out.',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
        });

        navigate('/login');
      } catch (error) {
        console.error('Logout error:', error);

        Swal.fire({
          title: 'Logout Failed',
          text: 'Something went wrong while logging out.',
          icon: 'error',
          confirmButtonText: 'OK',
        });
      }
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">

        {/* Brand Logo & Name */}
        <NavLink to="/information" className="flex items-center gap-3 group">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-primary to-secondary text-white font-black shadow-md shadow-primary/20 group-hover:scale-105 transition">
            मप्र
          </div>

          <div>
            <h1 className="text-base font-extrabold text-slate-900 leading-tight sm:text-lg">
              {t.appTitle}
            </h1>
            <p className="hidden text-xs text-slate-500 sm:block">
              {t.subTitle}
            </p>
          </div>
        </NavLink>

        {/* Right Action Bar */}
        <div className="flex items-center gap-2 sm:gap-3">

          {/* Public Mobile Status Check Link */}
          <NavLink
            to="/status"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 sm:px-3.5 py-2 text-xs font-extrabold shadow-2xs transition ${
                isActive
                  ? 'border-primary bg-primary text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`
            }
          >
            <SearchCheck size={14} />
            <span>{t.navCheckStatus}</span>
          </NavLink>

          {/* User Certificate Download Page Link */}
          <NavLink
            to="/certificate"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 sm:px-3.5 py-2 text-xs font-extrabold shadow-2xs transition ${
                isActive
                  ? 'border-primary bg-primary text-white'
                  : 'border-primary/20 bg-primary/5 text-primary hover:bg-primary/10'
              }`
            }
            title={
              language === 'hi'
                ? 'मोबाइल नंबर से प्रमाण-पत्र डाउनलोड करें'
                : 'Download Certificate using Mobile Number'
            }
          >
            <Download size={14} />
            <span className="sm:hidden">
              {language === 'hi' ? 'प्रमाण-पत्र' : 'Certificate'}
            </span>
            <span className="hidden sm:inline">
              {language === 'hi' ? 'प्रमाण-पत्र डाउनलोड' : 'Download Certificate'}
            </span>
          </NavLink>

          {/* Language Selector */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold shadow-2xs">
            <button
              onClick={() => setLanguage('hi')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                language === 'hi'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Languages size={14} />
              हिंदी
            </button>

            <button
              onClick={() => setLanguage('en')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                language === 'en'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>

          {/* User / Portal Login Button */}
          {isDashboardRole && user ? (
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">

              <NavLink
                to={getDashboardPathForRole(role)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/10 px-3 py-2 text-xs font-extrabold text-primary hover:bg-primary/20"
              >
                <LayoutDashboard size={14} />
                <span>{roleLabel}</span>
              </NavLink>

              {/* Logout */}
              <button
                onClick={handleLogout}
                title={t.logout}
                className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <NavLink
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-primary/20 transition hover:bg-primary-hover"
            >
              <LogIn size={15} />
              <span>{t.navLogin}</span>
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
};
