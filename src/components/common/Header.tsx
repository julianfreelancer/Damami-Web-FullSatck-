import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from '@/lib/router';
import {
  Check,
  ChevronDown,
  FileSpreadsheet,
  Globe,
  Home,
  Languages,
  LayoutDashboard,
  LogIn,
  LogOut,
  Users,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { isAnyAdminRole } from '../../permissions/permissions.constants';
import { getDashboardPathForRole } from '../../routes/RoleProtectedRoute';
import { SamajEmblem } from './SamajEmblem';

export interface HeaderProps {
  showCertificateDownload?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ showCertificateDownload = true }) => {
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [langOpen, setLangOpen] = useState(false);
  const desktopLangRef = useRef<HTMLDivElement>(null);
  const mobileLangRef = useRef<HTMLDivElement>(null);

  const isDashboardRole = isAnyAdminRole(role);
  const isHi = language === 'hi';

  const roleLabel =
    role === 'SUPERADMIN'
      ? t.roleSuperAdmin
      : role === 'TEHSIL_ADMIN'
        ? t.roleTehsilAdmin
        : role === 'DISTRICT_ADMIN'
          ? t.roleDistrictAdmin
          : t.roleAdmin;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inDesktop = desktopLangRef.current?.contains(target);
      const inMobile = mobileLangRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setLangOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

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

  const publicNavItems = [
    {
      to: '/information',
      label: isHi ? 'होम' : 'Home',
      mobileLabel: isHi ? 'होम' : 'Home',
      icon: <Home size={15} />,
    },
    {
      to: '/certificate',
      label: isHi ? 'डाउनलोड प्रमाण पत्र' : 'Download Certificate',
      mobileLabel: isHi ? 'सदस्य खोजें' : 'Members',
      icon: <Users size={15} />,
    },
    {
      to: '/form',
      label: isHi ? 'आवेदन फॉर्म' : 'Apply',
      mobileLabel: isHi ? 'आवेदन' : 'Apply',
      icon: <FileSpreadsheet size={15} />,
    },
  ];

  const renderLanguageDropdown = (compactMobile = false) => (
    <div ref={compactMobile ? mobileLangRef : desktopLangRef} className="relative">
      <button
        type="button"
        onClick={() => setLangOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/20 text-white shadow-xs backdrop-blur-md transition hover:bg-black/30 ${compactMobile ? 'px-2.5 py-1.5 text-[11px] font-bold' : 'px-3.5 py-2 text-xs font-bold'
          }`}
        aria-expanded={langOpen}
        aria-label="Select Language"
      >
        <Globe size={compactMobile ? 13 : 14} className="text-white/90 shrink-0" />
        <span>
          {compactMobile
            ? isHi
              ? 'भाषा'
              : 'Lang'
            : isHi
              ? 'भाषा / Language'
              : 'Language / भाषा'}
        </span>
        <ChevronDown
          size={13}
          className={`text-white/80 transition-transform ${langOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {langOpen && (
        <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-2xl z-50">
          <button
            type="button"
            onClick={() => {
              setLanguage('hi');
              setLangOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition ${language === 'hi'
              ? 'bg-primary/10 text-primary'
              : 'text-slate-700 hover:bg-slate-50'
              }`}
          >
            <span className="flex items-center gap-2">
              <Languages size={14} className="text-primary" />
              <span>हिंदी (Hindi)</span>
            </span>
            {language === 'hi' && <Check size={14} className="text-primary" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setLanguage('en');
              setLangOpen(false);
            }}
            className={`mt-0.5 flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition ${language === 'en'
              ? 'bg-primary/10 text-primary'
              : 'text-slate-700 hover:bg-slate-50'
              }`}
          >
            <span className="flex items-center gap-2">
              <Globe size={14} className="text-slate-500" />
              <span>English</span>
            </span>
            {language === 'en' && <Check size={14} className="text-primary" />}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <header
        className="no-print sticky top-0 z-40 shadow-md"
      style={{
        background: 'linear-gradient(95deg, #0b3c49 0%, #0f4c5c 52%, #244755 100%)',
      }}
    >
      {/* Decorative Accent Swooshes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <svg
          className="absolute inset-x-0 bottom-0 h-9 w-full"
          viewBox="0 0 1440 48"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0 44C240 20 420 46 680 34C960 22 1190 6 1440 28V48H0V44Z"
            fill="#ffffff"
            fillOpacity="0.10"
          />
          <path
            d="M0 46C280 28 520 46 820 38C1080 30 1270 16 1440 34V48H0V46Z"
            fill="#ffffff"
            fillOpacity="0.16"
          />
        </svg>
      </div>

      {/* Main Header Content */}
      <div className="relative mx-auto max-w-[1340px] px-3 sm:px-6">
        <div className="flex items-center justify-between gap-2 py-2.5 sm:py-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <NavLink to="/information" className="flex items-center gap-2.5 sm:gap-3 group min-w-0">
              <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                <SamajEmblem size={42} withBadge />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-sm font-black tracking-tight text-white sm:text-xl leading-tight">
                  {t.appTitle}
                </h1>
                <p className="truncate text-[10px] font-medium text-white/80 sm:text-xs">
                  {t.subTitle}
                </p>
              </div>
            </NavLink>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {showCertificateDownload && (
              <nav className="hidden lg:flex items-center gap-1 rounded-full border border-white/15 bg-black/20 p-1 backdrop-blur-md">
                {publicNavItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition ${isActive
                        ? 'bg-white text-primary shadow-2xs border border-white'
                        : 'text-white/90 hover:bg-white/10 hover:text-white border border-transparent'
                      }`
                    }
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            )}

            {/* Language Dropdown - always visible in top bar (compact on mobile, full on desktop) */}
            <div className="hidden sm:block">
              {renderLanguageDropdown(false)}
            </div>
            <div className="block sm:hidden">
              {renderLanguageDropdown(true)}
            </div>

            {isDashboardRole && user ? (
              <div className="flex items-center gap-1.5 sm:gap-2 border-l border-white/15 pl-2 sm:pl-2.5">
                <NavLink
                  to={getDashboardPathForRole(role)}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-white/25 transition"
                >
                  <LayoutDashboard size={14} />
                  <span>{roleLabel}</span>
                </NavLink>

                <button
                  type="button"
                  onClick={handleLogout}
                  title={t.logout}
                  className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-white/20 bg-black/20 text-white transition hover:bg-rose-500/80 hover:border-rose-300"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                className={`${showCertificateDownload ? 'hidden sm:inline-flex' : 'inline-flex'
                  } items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-extrabold text-white shadow-2xs transition hover:bg-white/25`}
              >
                <LogIn size={14} />
                <span>{t.navLogin}</span>
              </NavLink>
            )}
          </div>
        </div>
      </div>
    </header>

      {/* Mobile Fixed Bottom Navigation Bar (Public Portal) */}
      {showCertificateDownload && (
        <nav
          aria-label="Mobile Navigation"
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(15,76,92,0.08)] lg:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-3 gap-1.5 px-2.5 py-1.5">
            {publicNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-[10.5px] font-bold transition ${
                    isActive
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-primary'
                  }`
                }
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="text-center leading-tight">{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  );
};
