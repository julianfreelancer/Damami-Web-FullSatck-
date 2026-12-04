import React, { useState } from 'react';
import {
  UserPlus,
  RefreshCw,
  Eye,
  EyeOff,
  Check,
  Copy,
  MapPin,
  Building2,
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { superAdminApi } from '../../../api/superAdmin.api';
import { getDistricts, getTehsilsByDistrict } from '../../../utils/locationData';
import { sanitizeMobile, sanitizeText } from '../../../utils/sanitize';
import { showAlert } from '../../../utils/alert';
import { useLanguage } from '../../../contexts/LanguageContext';

interface AddAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddAdminModal: React.FC<AddAdminModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { language, t } = useLanguage();
  const isHi = language === 'hi';

  const [role, setRole] = useState<'TEHSIL_ADMIN' | 'DISTRICT_ADMIN'>('TEHSIL_ADMIN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [assignedDistrict, setAssignedDistrict] = useState('');
  const [assignedTehsil, setAssignedTehsil] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [copied, setCopied] = useState(false);
  const [createdInfo, setCreatedInfo] = useState<{
    name: string;
    email: string;
    mobile: string;
    password: string;
    roleLabel: string;
    area: string;
  } | null>(null);

  const districts = getDistricts();
  const tehsils = getTehsilsByDistrict(assignedDistrict);

  const resetForm = () => {
    setRole('TEHSIL_ADMIN');
    setName('');
    setEmail('');
    setMobile('');
    setPassword('');
    setAssignedDistrict('');
    setAssignedTehsil('');
    setShowPassword(false);
    setFormError('');
    setCopied(false);
    setCreatedInfo(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let pwd = '';
    for (let i = 0; i < 8; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(`${pwd}@9`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      showAlert.warning(t.errorOccurred, isHi ? 'कृपया एडमिन का नाम दर्ज करें।' : 'Please enter admin name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showAlert.warning(t.errorOccurred, isHi ? 'कृपया मान्य ईमेल पता दर्ज करें।' : 'Please enter a valid email.');
      return;
    }
    if (!password.trim() || password.trim().length < 6) {
      showAlert.warning(t.errorOccurred, isHi ? 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' : 'Password must be at least 6 characters.');
      return;
    }
    if (!assignedDistrict) {
      showAlert.warning(t.errorOccurred, isHi ? 'कृपया जिला चुनें।' : 'Please select a District.');
      return;
    }
    if (role === 'TEHSIL_ADMIN' && !assignedTehsil) {
      showAlert.warning(t.errorOccurred, isHi ? 'कृपया तहसील चुनें।' : 'Please select a Tehsil.');
      return;
    }

    setFormError('');
    setSaving(true);
    try {
      await superAdminApi.createAdmin({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        password: password.trim(),
        role,
        assignedDistrict,
        assignedTehsil: role === 'TEHSIL_ADMIN' ? assignedTehsil : '',
      });

      const areaText =
        role === 'TEHSIL_ADMIN' ? `${assignedTehsil}, ${assignedDistrict}` : assignedDistrict;
      const roleLabel =
        role === 'TEHSIL_ADMIN' ? t.roleTehsilAdmin : t.roleDistrictAdmin;

      setCreatedInfo({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        password: password.trim(),
        roleLabel,
        area: areaText,
      });

      showAlert.success(
        isHi ? 'एडमिन खाता बनाया गया' : 'Admin Created',
        `${name.trim()} (${roleLabel} - ${areaText})`,
      );
      onSuccess();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || err?.message || 'एडमिन बनाने में विफल';
      setFormError(msg);
      if (!err?.response) {
        showAlert.error(t.errorOccurred, msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const copyCredentials = () => {
    if (!createdInfo) return;
    const text = `*MP Damami Samaj - ${createdInfo.roleLabel} Login*
Name: ${createdInfo.name}
Area: ${createdInfo.area}
Login Email: ${createdInfo.email}
Mobile: ${createdInfo.mobile || 'N/A'}
Password: ${createdInfo.password}
Portal: ${window.location.origin}/login`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t.addAreaAdmin}
      maxWidth="lg"
    >
      {createdInfo ? (
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/70 p-5 space-y-3">
            <p className="text-sm font-black text-emerald-900 flex items-center gap-2">
              <Check size={18} className="text-emerald-600" />
              {isHi ? 'एडमिन लॉगिन विवरण तैयार है:' : 'Admin Login Credentials Ready:'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-white rounded-xl border border-emerald-200 p-4">
              <div>
                <span className="text-slate-400 font-bold">{t.role}:</span>{' '}
                <span className="font-extrabold text-slate-900">{createdInfo.roleLabel}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold">{t.assignedArea}:</span>{' '}
                <span className="font-extrabold text-teal-800">{createdInfo.area}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold">{t.email}:</span>{' '}
                <span className="font-extrabold text-slate-900">{createdInfo.email}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold">{t.passwordLabel}:</span>{' '}
                <span className="font-mono font-extrabold text-rose-700">{createdInfo.password}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={copyCredentials}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 transition"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? (isHi ? 'कॉपी हो गया' : 'Copied!') : isHi ? 'विवरण कॉपी करें' : 'Copy Credentials'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                <UserPlus size={14} />
                {isHi ? 'एक और एडमिन जोड़ें' : 'Add Another'}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="ml-auto rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {formError}
            </div>
          )}
          {/* Role Switcher: Tehsil Admin vs District Admin */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-2">
              {isHi ? 'एडमिन का स्तर चुनें *' : 'Select Admin Level *'}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('TEHSIL_ADMIN')}
                className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-left transition ${
                  role === 'TEHSIL_ADMIN'
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div
                  className={`grid h-9 w-9 place-items-center rounded-xl ${
                    role === 'TEHSIL_ADMIN'
                      ? 'bg-primary text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <MapPin size={17} />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900">{t.roleTehsilAdmin}</p>
                  <p className="text-[10px] font-semibold text-slate-500">
                    {isHi ? 'प्रथम स्तर सत्यापन' : 'Tehsil-scoped'}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('DISTRICT_ADMIN');
                  setAssignedTehsil('');
                }}
                className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-left transition ${
                  role === 'DISTRICT_ADMIN'
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div
                  className={`grid h-9 w-9 place-items-center rounded-xl ${
                    role === 'DISTRICT_ADMIN'
                      ? 'bg-primary text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Building2 size={17} />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900">{t.roleDistrictAdmin}</p>
                  <p className="text-[10px] font-semibold text-slate-500">
                    {isHi ? 'द्वितीय स्तर सत्यापन' : 'District-scoped'}
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Assigned District & Tehsil */}
          <div className={`grid gap-3 ${role === 'TEHSIL_ADMIN' ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.districtLabel} *
              </label>
              <select
                required
                value={assignedDistrict}
                onChange={(e) => {
                  setAssignedDistrict(e.target.value);
                  setAssignedTehsil('');
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold outline-none focus:border-teal-600 focus:bg-white"
              >
                <option value="">{t.selectDistrict}</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {role === 'TEHSIL_ADMIN' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.tehsilLabel} *
                </label>
                <select
                  required
                  value={assignedTehsil}
                  disabled={!assignedDistrict}
                  onChange={(e) => setAssignedTehsil(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold outline-none focus:border-teal-600 focus:bg-white disabled:opacity-50"
                >
                  <option value="">{assignedDistrict ? t.selectTehsil : t.firstSelectDistrict}</option>
                  {tehsils.map((teh) => (
                    <option key={teh.id} value={teh.name}>
                      {teh.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Admin Profile & Credentials */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.adminName} *
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(sanitizeText(e.target.value, 100))}
                placeholder={isHi ? 'पूरा नाम लिखें' : 'Full Name'}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.mobile}
              </label>
              <input
                type="tel"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(sanitizeMobile(e.target.value))}
                placeholder="10-digit mobile"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.emailLabel} *
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@damamisamaj.org"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  {t.passwordLabel} *
                </label>
                <button
                  type="button"
                  onClick={generatePassword}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:underline"
                >
                  <RefreshCw size={11} />
                  {isHi ? 'जनरेट करें' : 'Generate'}
                </button>
              </div>
              <div className="relative">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2.5 text-sm outline-none focus:border-teal-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-primary-hover transition disabled:opacity-60"
            >
              <UserPlus size={14} />
              {saving ? t.saving : t.addAreaAdmin}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
