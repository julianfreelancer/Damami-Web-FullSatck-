import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import type { FamilyMember, UserRecord } from '../../../types/user.types';
import { useLanguage } from '../../../contexts/LanguageContext';
import { getDistricts } from '../../../utils/locationData';
import { showAlert } from '../../../utils/alert';
import { sanitizeAge, sanitizeMobile, sanitizeText } from '../../../utils/sanitize';
import { superAdminCreateUserSchema } from '../../../schemas/user.schema';
import { memberZodSchema } from '../../../schemas/form.schema';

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

  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [showMemberInput, setShowMemberInput] = useState(false);
  const [newMember, setNewMember] = useState<FamilyMember>({
    id: '',
    nameAddressGotra: '',
    age: '',
    gender: 'पुरुष',
    education: '',
    occupation: '',
    income: '',
    maritalStatus: 'अविवाहित',
    relationToHead: '',
    mobile: '',
    details: '',
    photo: null,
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
      setFamilyMembers(initialData.familyMembers || []);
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
      setFamilyMembers([]);
    }
    setShowMemberInput(false);
  }, [initialData, isOpen]);

  const handleAddFamilyMember = () => {
    const parsed = memberZodSchema.safeParse(newMember);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'कृपया सदस्य का सही विवरण दर्ज करें';
      showAlert.warning(t.errorOccurred || 'Validation Error', msg);
      return;
    }

    setFamilyMembers((prev) => [
      ...prev,
      {
        ...newMember,
        id: `fm-${Date.now()}-${prev.length + 1}`,
      },
    ]);
    setNewMember({
      id: '',
      nameAddressGotra: '',
      age: '',
      gender: 'पुरुष',
      education: '',
      occupation: '',
      income: '',
      maritalStatus: 'अविवाहित',
      relationToHead: '',
      mobile: '',
      details: '',
      photo: null,
    });
    setShowMemberInput(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload = { ...form, familyMembers };
    const result = superAdminCreateUserSchema.safeParse(payload);
    if (!result.success) {
      const msg = result.error.issues[0]?.message || (t.fillCarefullySub || 'Please fill the form correctly');
      showAlert.warning(t.errorOccurred || 'Validation Error', msg);
      return;
    }

    onSubmit(payload);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? t.editUser : t.addUser}
      maxWidth="lg"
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

        {/* Optional Family Members Section */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-teal-700" />
              <span className="text-xs font-extrabold text-slate-800">
                Family Members ({familyMembers.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowMemberInput((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
            >
              <Plus size={14} />
              {showMemberInput ? 'Close' : 'Add Member'}
            </button>
          </div>

          {showMemberInput && (
            <div className="rounded-xl border border-teal-200 bg-white p-3 space-y-2.5">
              <input
                type="text"
                placeholder="सदस्य का नाम / पता / गोत्र *"
                value={newMember.nameAddressGotra}
                onChange={(e) =>
                  setNewMember({ ...newMember, nameAddressGotra: sanitizeText(e.target.value, 100) })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  placeholder="उम्र (Age) *"
                  value={newMember.age}
                  onChange={(e) => setNewMember({ ...newMember, age: sanitizeAge(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
                />
                <select
                  value={newMember.gender}
                  onChange={(e) => setNewMember({ ...newMember, gender: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
                >
                  <option value="पुरुष">पुरुष</option>
                  <option value="महिला">महिला</option>
                  <option value="अन्य">अन्य</option>
                </select>
                <input
                  type="text"
                  placeholder="संबंध (Relation)"
                  value={newMember.relationToHead}
                  onChange={(e) =>
                    setNewMember({ ...newMember, relationToHead: sanitizeText(e.target.value, 50) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
                />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="मोबाइल (Mobile)"
                  value={newMember.mobile}
                  onChange={(e) =>
                    setNewMember({ ...newMember, mobile: sanitizeMobile(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddFamilyMember}
                  className="rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
                >
                  Add to List
                </button>
              </div>
            </div>
          )}

          {familyMembers.length > 0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {familyMembers.map((m, idx) => (
                <div
                  key={m.id || idx}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="truncate pr-2">
                    <span className="font-bold text-slate-800">{m.nameAddressGotra}</span>
                    <span className="ml-2 text-slate-500">
                      ({m.age} yrs, {m.gender}{m.relationToHead ? `, ${m.relationToHead}` : ''})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFamilyMembers((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 hover:text-rose-800 shrink-0"
                    title="Remove"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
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
