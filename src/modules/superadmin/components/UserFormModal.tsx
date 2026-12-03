import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import type { UserRecord } from '../../../types/user.types';
import { useLanguage } from '../../../contexts/LanguageContext';
import { getDistricts } from '../../../utils/locationData';
import { showAlert } from '../../../utils/alert';
import { sanitizeMobile, sanitizeText } from '../../../utils/sanitize';
import { superAdminCreateUserSchema } from '../../../schemas/user.schema';

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<UserRecord>) => void;
  initialData?: UserRecord | null;
}

export const UserFormModal: React.FC<UserFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const { t } = useLanguage();

  const [form, setForm] = useState({
    name: '',
    fatherName: '',
    gotra: '',
    district: '',
    mobile: '',
    email: '',
    paymentStatus: 'unpaid' as 'paid' | 'unpaid' | 'pending',
  });

  useEffect(() => {
    if (initialData) {
      setForm({
        name: initialData.name || '',
        fatherName: initialData.fatherName || '',
        gotra: initialData.gotra || '',
        district: initialData.district || '',
        mobile: initialData.mobile || '',
        email: initialData.email || '',
        paymentStatus: initialData.paymentStatus || 'unpaid',
      });
    } else {
      setForm({
        name: '',
        fatherName: '',
        gotra: '',
        district: '',
        mobile: '',
        email: '',
        paymentStatus: 'unpaid',
      });
    }
  }, [initialData, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const result = superAdminCreateUserSchema.safeParse(form);
    if (!result.success) {
      const msg = result.error.issues[0]?.message || (t.fillCarefullySub || 'Please fill the form correctly');
      showAlert.warning(t.errorOccurred || 'Validation Error', msg);
      return;
    }

    onSubmit(form);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? t.editUser : t.addUser}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">{t.name} *</label>
          <input
            required
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: sanitizeText(e.target.value, 100) })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-500/10"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t.fatherName}</label>
            <input
              type="text"
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: sanitizeText(e.target.value, 100) })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-500/10"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t.gotra}</label>
            <input
              type="text"
              value={form.gotra}
              onChange={(e) => setForm({ ...form, gotra: sanitizeText(e.target.value, 50) })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-500/10"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t.cityDistrict}</label>
            <select
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-500/10"
            >
              <option value="">{t.selectDistrict}</option>
              {getDistricts().map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t.mobile}</label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder={t.mobilePlaceholder}
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: sanitizeMobile(e.target.value) })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-500/10"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">{t.paymentStatus}</label>
          <select
            value={form.paymentStatus}
            onChange={(e) => setForm({ ...form, paymentStatus: e.target.value as 'paid' | 'unpaid' | 'pending' })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
          >
            <option value="unpaid">{t.unpaid}</option>
            <option value="pending">{t.verificationPending}</option>
            <option value="paid">{t.paid}</option>
          </select>
        </div>

        <div className="mt-6 flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white shadow-md shadow-teal-700/20 hover:bg-teal-800"
          >
            {t.saveChanges}
          </button>
        </div>
      </form>
    </Modal>
  );
};
