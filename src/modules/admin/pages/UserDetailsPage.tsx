import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from '@/lib/router';
import {
  ArrowLeft,
  User,
  Users,
  MapPin,
  Phone,
  Mail,
  Calendar,
  CreditCard,
  Briefcase,
  GraduationCap,
  Heart,
  IndianRupee,
  Hash,
  CheckCircle2,
  Edit3,
  Save,
  X,
  Plus,
  Trash2,
  Upload,
  Image as ImageIcon,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  Download,
  LockKeyhole,
  Award,
  Eye,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { hasPermission } from '../../../permissions/permission.utils';
import { adminApi } from '../../../api/admin.api';
import { superAdminApi } from '../../../api/superAdmin.api';
import { userApi } from '../../../api/user.api';
import type { UserRecord, FamilyMember } from '../../../types/user.types';
import { LoadingState } from '../../../components/common/LoadingState';
import { showAlert } from '../../../utils/alert';
import { sanitizeMobile, sanitizeAge, sanitizeDigits, sanitizeEmail, sanitizeText } from '../../../utils/sanitize';
import { updateUserZodSchema } from '../../../schemas/user.schema';
import { memberZodSchema } from '../../../schemas/form.schema';
import { CertificateCard } from '../../../components/certificate/CertificateCard';
import { CertificatePreviewModal } from '../../../components/certificate/CertificatePreviewModal';
import { VerificationStageBadge } from '../../../components/common/VerificationStageBadge';
import { VerificationTimeline } from '../../../components/common/VerificationTimeline';
import { buildCertificateData, executeCertificateDownload } from '../../../utils/certificateDownload';
import {
  canActorRejectUser,
  canActorVerifyUser,
  promptAndExecuteVerification,
} from '../../../utils/verificationActions';

/* -------------------------------------------------------------------------- */
/*                               Detail Item                                  */
/* -------------------------------------------------------------------------- */

const DetailItem = ({
  icon: Icon,
  label,
  value,
}: {
  icon?: React.ElementType;
  label: string;
  value?: React.ReactNode;
}) => {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 transition hover:bg-slate-50">
      <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-slate-500">
        {Icon && <Icon size={14} className="text-teal-700" />}
        <span>{label}</span>
      </div>
      <div className="break-words text-sm font-extrabold text-slate-900">
        {value || '-'}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                              Section Header                                */
/* -------------------------------------------------------------------------- */

const SectionHeader = ({
  icon: Icon,
  title,
  description,
  count,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
  count?: number;
  action?: React.ReactNode;
}) => {
  return (
    <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-teal-700/10 text-teal-700">
          <Icon size={20} />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-xs font-semibold text-slate-500">{description}</p>}
        </div>
      </div>
      <div className="flex items-center gap-3">
        {typeof count === 'number' && (
          <span className="rounded-full bg-teal-100/70 px-3.5 py-1 text-xs font-extrabold text-teal-900">
            {count} {count === 1 ? 'Member' : 'Members'}
          </span>
        )}
        {action}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                              Status Badge                                  */
/* -------------------------------------------------------------------------- */

const StatusBadge = ({
  children,
  type = 'default',
}: {
  children: React.ReactNode;
  type?: 'success' | 'warning' | 'danger' | 'default';
}) => {
  const styles = {
    success: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-100 text-amber-800 border-amber-200',
    danger: 'bg-rose-100 text-rose-800 border-rose-200',
    default: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-extrabold ${styles[type]}`}>
      {children}
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/*                           User Details Page                                 */
/* -------------------------------------------------------------------------- */

export const UserDetailsPage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { role, permissions } = useAuth();
  const { language, t } = useLanguage();
  const isHi = language === 'hi';

  const [user, setUser] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloadingCert, setDownloadingCert] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const hiddenCertRef = useRef<HTMLDivElement>(null);

  // Permission logic
  const canUpdate = role === 'SUPERADMIN' || hasPermission(role, permissions, 'updateUser');

  // Editable Form State
  const [formData, setFormData] = useState<Partial<UserRecord>>({});
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);

  // Family member currently being added/edited
  const [editingMemberIndex, setEditingMemberIndex] = useState<number | null>(null);
  const [memberForm, setMemberForm] = useState<FamilyMember>({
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

  const loadUserData = async () => {
    if (!userId) {
      setError('User ID not provided');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let data: UserRecord | undefined;
      if (role === 'SUPERADMIN') {
        data = await superAdminApi.getUserById(userId);
      } else {
        data = await adminApi.getUserById(userId);
      }

      if (data) {
        setUser(data);
        setFormData(data);
        setUserRole(((data as unknown as { role?: string }).role?.toUpperCase() || 'USER') as 'USER' | 'ADMIN' | 'SUPERADMIN');
        setFamilyMembers(data.familyMembers || []);
        if (searchParams.get('edit') === 'true' && canUpdate) {
          setIsEditing(true);
        }
      } else {
        setError('User record not found');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load user details');
    } finally {
      setLoading(false);
    }
  };

  const [userRole, setUserRole] = useState<'USER' | 'ADMIN' | 'SUPERADMIN'>('USER');
  const [isPromoting, setIsPromoting] = useState(false);

  const handleToggleAdminRole = async () => {
    if (!user) return;
    const isRemoving = userRole === 'ADMIN';
    const confirmed = await showAlert.confirm(
      isRemoving ? 'एडमिन पद हटाएं (Revoke Admin Role)?' : 'एडमिन बनाएं (Promote to Admin)?',
      isRemoving
        ? `क्या आप वाकई ${user.name} से एडमिन अधिकार वापस लेकर सामान्य सदस्य बनाना चाहते हैं?`
        : `क्या आप वाकई ${user.name} को एडमिन बनाना चाहते हैं? वे एडमिन प्रबंधन पैनल में दिखाई देंगे।`,
      isRemoving ? 'हाँ, पद हटाएं' : 'हाँ, एडमिन बनाएं',
      'रद्द करें',
    );

    if (!confirmed) return;

    setIsPromoting(true);
    try {
      if (isRemoving) {
        await superAdminApi.revokeAdminRole(user.id || user.regId);
        setUserRole('USER');
        await showAlert.success(
          'एडमिन पद हटाया गया (Role Revoked)',
          `${user.name} को पुनः सामान्य सदस्य बना दिया गया है।`,
        );
      } else {
        await superAdminApi.promoteUserToAdmin(user.id || user.regId);
        setUserRole('ADMIN');
        await showAlert.success(
          'सफलतापूर्वक एडमिन बनाया गया (Promoted to Admin)',
          `${user.name} अब एडमिन बन चुके हैं और एडमिन प्रबंधन सूची में शामिल हैं।`,
        );
      }
    } catch (err: any) {
      showAlert.error('भूमिका बदलने में त्रुटि हुई', err.message || 'कृपया पुनः प्रयास करें।');
    } finally {
      setIsPromoting(false);
    }
  };

  useEffect(() => {
    loadUserData();
  }, [userId, role]);

  const handleStartEdit = () => {
    if (!canUpdate) {
      showAlert.error('अधिकार अस्वीकृत (Permission Denied)', 'उपयोगकर्ता का विवरण बदलने के लिए एडमिन अनुमति आवश्यक है।');
      return;
    }
    if (user) {
      setFormData({
        ...user,
        mobile: user.mobile || user.familyMembers?.find((m) => m.mobile)?.mobile || '',
      });
      setFamilyMembers(user.familyMembers || []);
      setIsEditing(true);
    }
  };

  const handleCancelEdit = () => {
    if (user) {
      setFormData({
        ...user,
        mobile: user.mobile || user.familyMembers?.find((m) => m.mobile)?.mobile || '',
      });
      setFamilyMembers(user.familyMembers || []);
    }
    setIsEditing(false);
    setEditingMemberIndex(null);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canUpdate) {
      showAlert.error('अधिकार अस्वीकृत (Permission Denied)', 'उपयोगकर्ता का विवरण बदलने की अनुमति नहीं है।');
      return;
    }

    if (!formData.name?.trim()) {
      showAlert.warning('नाम आवश्यक है', 'कृपया सदस्य का नाम दर्ज करें।');
      return;
    }

    const payload: Partial<UserRecord> = {
      ...formData,
      familyMembers: familyMembers,
    };

    // Zod schema validation
    const validationResult = updateUserZodSchema.safeParse(payload);
    if (!validationResult.success) {
      const firstIssue = validationResult.error.issues[0];
      showAlert.warning('अमान्य विवरण (Validation Error)', firstIssue.message);
      return;
    }

    setSaving(true);
    showAlert.loading('सहेजा जा रहा है...', 'विवरण अद्यतन किया जा रहा है...');

    try {
      let updatedUser: UserRecord;
      if (role === 'SUPERADMIN') {
        updatedUser = await superAdminApi.updateUser(user!.id, payload);
      } else {
        updatedUser = await adminApi.updateUser(user!.id, payload, role, permissions);
      }
      setUser(updatedUser);
      setFormData(updatedUser);
      setFamilyMembers(updatedUser.familyMembers || []);
      setIsEditing(false);
      setEditingMemberIndex(null);
      showAlert.close();
      await showAlert.success('विवरण सुरक्षित हुआ (User Updated)', 'उपयोगकर्ता का विवरण सफलतापूर्वक अद्यतन कर दिया गया है।');
    } catch (err: any) {
      showAlert.close();
      showAlert.error('अद्यतन विफल (Update Failed)', err.message || 'विवरण सहेजने में त्रुटि हुई।');
    } finally {
      setSaving(false);
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                         Family Member Operations                           */
  /* -------------------------------------------------------------------------- */

  const resetMemberForm = () => {
    setMemberForm({
      id: `fm-${Date.now()}`,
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
    setEditingMemberIndex(null);
  };

  const handleOpenAddMember = () => {
    resetMemberForm();
    setEditingMemberIndex(-1); // -1 signifies adding new member
  };

  const handleOpenEditMember = (index: number) => {
    const mem = familyMembers[index];
    setMemberForm({ ...mem, relationToHead: mem.relationToHead || '' });
    setEditingMemberIndex(index);
  };

  const handleRemoveMember = async (index: number) => {
    if (!canUpdate || !user) {
      showAlert.error('अधिकार अस्वीकृत (Permission Denied)', 'परिवार सदस्य हटाने की अनुमति नहीं है।');
      return;
    }

    const mem = familyMembers[index];
    const confirmed = await showAlert.confirm(
      'सदस्य हटाएं (Delete Member)?',
      `क्या आप वाकई "${mem.nameAddressGotra || 'इस सदस्य'}" को सूची से हटाना चाहते हैं?`,
      'हाँ, हटाएं',
      'रद्द करें',
    );

    if (!confirmed) return;

    const memberId = mem.id || (mem as unknown as { _id?: string })._id;
    try {
      showAlert.loading('हटाया जा रहा है...', 'परिवार सदस्य हटाया जा रहा है...');
      let updated: FamilyMember[];
      if (memberId) {
        updated = await userApi.deleteFamilyMember(user.id, String(memberId));
      } else {
        const nextMembers = familyMembers.filter((_, i) => i !== index);
        const updatedUser =
          role === 'SUPERADMIN'
            ? await superAdminApi.updateUser(user.id, { familyMembers: nextMembers })
            : await adminApi.updateUser(user.id, { familyMembers: nextMembers }, role, permissions);
        updated = updatedUser.familyMembers || nextMembers;
      }

      setFamilyMembers(updated);
      setUser((prev) => (prev ? { ...prev, familyMembers: updated } : prev));
      setFormData((prev) => ({ ...prev, familyMembers: updated }));
      if (editingMemberIndex === index) {
        resetMemberForm();
      }
      showAlert.close();
      showAlert.success('परिवार सदस्य हटा दिया गया');
    } catch (err: any) {
      showAlert.close();
      showAlert.error('त्रुटि (Delete Failed)', err?.response?.data?.message || err?.message || 'सदस्य हटाने में त्रुटि हुई।');
    }
  };

  const handleMemberPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showAlert.warning('अति बड़ा आकार', 'कृपया 5MB से छोटी फ़ोटो चुनें।');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setMemberForm((prev) => ({ ...prev, photo: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveMember = async () => {
    if (!canUpdate || !user) {
      showAlert.error('अधिकार अस्वीकृत (Permission Denied)', 'परिवार सदस्य सहेजने की अनुमति नहीं है।');
      return;
    }

    if (!memberForm.nameAddressGotra.trim()) {
      showAlert.warning('विवरण आवश्यक है', 'कृपया परिवार सदस्य का नाम / पता / गोत्र दर्ज करें।');
      return;
    }

    // Zod validation on family member
    const memberValidation = memberZodSchema.safeParse(memberForm);
    if (!memberValidation.success) {
      const firstIssue = memberValidation.error.issues[0];
      showAlert.warning('अमान्य सदस्य विवरण (Member Incomplete)', firstIssue.message);
      return;
    }

    try {
      showAlert.loading('सहेजा जा रहा है...', 'परिवार सदस्य सुरक्षित किया जा रहा है...');
      let updatedMembers: FamilyMember[];

      if (editingMemberIndex === -1) {
        const newMember: FamilyMember = {
          ...memberForm,
          id: memberForm.id || `fm-${Date.now()}`,
        };
        updatedMembers = await userApi.addFamilyMember(user.id, newMember);
        showAlert.close();
        showAlert.success('सदस्य जोड़ा गया (Member Added)');
      } else if (editingMemberIndex !== null && editingMemberIndex >= 0) {
        const existingMember = familyMembers[editingMemberIndex];
        const memberId =
          existingMember?.id ||
          (existingMember as unknown as { _id?: string })?._id ||
          memberForm.id;

        if (memberId) {
          updatedMembers = await userApi.updateFamilyMember(user.id, String(memberId), memberForm);
        } else {
          const nextMembers = [...familyMembers];
          nextMembers[editingMemberIndex] = memberForm;
          const updatedUser =
            role === 'SUPERADMIN'
              ? await superAdminApi.updateUser(user.id, { familyMembers: nextMembers })
              : await adminApi.updateUser(user.id, { familyMembers: nextMembers }, role, permissions);
          updatedMembers = updatedUser.familyMembers || nextMembers;
        }
        showAlert.close();
        showAlert.success('सदस्य अद्यतन हुआ (Member Updated)');
      } else {
        showAlert.close();
        return;
      }

      setFamilyMembers(updatedMembers);
      setUser((prev) => (prev ? { ...prev, familyMembers: updatedMembers } : prev));
      setFormData((prev) => ({ ...prev, familyMembers: updatedMembers }));
      resetMemberForm();
    } catch (err: any) {
      showAlert.close();
      showAlert.error(
        'सहेजने में त्रुटि (Save Failed)',
        err?.response?.data?.message || err?.message || 'परिवार सदस्य सहेजने में त्रुटि हुई।',
      );
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                               Render UI                                    */
  /* -------------------------------------------------------------------------- */

  if (loading) {
    return (
      <div className="p-8">
        <LoadingState />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center shadow-xs">
          <AlertCircle size={44} className="mx-auto mb-3 text-rose-600" />
          <h2 className="text-xl font-extrabold text-rose-950">User Not Found</h2>
          <p className="mt-1 text-sm font-semibold text-rose-700">{error || 'The requested user record could not be retrieved.'}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white shadow-md hover:bg-teal-800"
          >
            <ArrowLeft size={18} />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const isPaid = (isEditing ? formData.paymentStatus : user.paymentStatus)?.toLowerCase() === 'paid';
  const isActive = (isEditing ? formData.status : user.status)?.toLowerCase() === 'active';
  const certData = buildCertificateData(user);

  const handleCertRecorded = (newCount?: number) => {
    setUser((prev) =>
      prev
        ? {
            ...prev,
            certificateDownloaded: true,
            certificateDownloadCount: newCount ?? (prev.certificateDownloadCount || 0) + 1,
          }
        : prev,
    );
    setFormData((prev) => ({ ...prev, certificateDownloaded: true }));
  };

  const handleDirectCertificateDownload = async () => {
    if (!user) return;
    if (!isPaid) {
      showAlert.warning(
        'Payment Verification Required (भुगतान सत्यापन लंबित)',
        'Certificate can only be downloaded after the membership fee payment is verified as Paid.',
      );
      return;
    }
    if (!hiddenCertRef.current || downloadingCert) return;

    setDownloadingCert(true);
    try {
      await executeCertificateDownload({
        element: hiddenCertRef.current,
        targetId: user.id || user.regId,
        registrationId: certData.registration,
        onRecorded: handleCertRecorded,
      });
    } finally {
      setDownloadingCert(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="space-y-4 border-b border-slate-200 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => navigate(-1)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 hover:text-slate-950 shadow-xs"
              title="Go Back"
            >
              <ArrowLeft size={20} />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-teal-800 whitespace-nowrap">
                  {role === 'SUPERADMIN'
                    ? 'Super Admin Portal'
                    : role === 'TEHSIL_ADMIN'
                      ? 'Tehsil Admin Portal'
                      : role === 'DISTRICT_ADMIN'
                        ? 'District Admin Portal'
                        : 'Admin Portal'}
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                  User Management
                </span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {isEditing ? 'Update User Details' : 'User Profile Details'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <VerificationStageBadge stage={user.verificationStage} />
            <StatusBadge type={isActive ? 'success' : 'default'}>
              Status: {isEditing ? formData.status : user.status}
            </StatusBadge>
            <StatusBadge type={isPaid ? 'success' : 'warning'}>
              Payment: {isEditing ? formData.paymentStatus : user.paymentStatus}
            </StatusBadge>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
          {/* Certificate Preview & Download Actions */}
          {!isEditing && (
            <>
              <button
                type="button"
                onClick={() => setIsCertModalOpen(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 shadow-2xs transition hover:bg-slate-50"
              >
                <Eye size={15} className="text-teal-700" />
                Preview Certificate
              </button>

              <button
                type="button"
                disabled={downloadingCert}
                onClick={handleDirectCertificateDownload}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-extrabold transition disabled:opacity-60 ${
                  isPaid
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700'
                    : 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
                title={
                  isPaid
                    ? 'Download Membership Certificate PDF'
                    : 'Certificate download unlocks after payment is Paid'
                }
              >
                {isPaid ? <Download size={15} /> : <LockKeyhole size={15} />}
                {downloadingCert
                  ? t.downloading
                  : isPaid
                    ? 'Download Certificate'
                    : 'Certificate Locked'}
              </button>
            </>
          )}

          {/* Super Admin Promotion Action Button */}
          {role === 'SUPERADMIN' && (
            <button
              type="button"
              disabled={isPromoting}
              onClick={handleToggleAdminRole}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-extrabold shadow-sm transition disabled:opacity-50 ${
                userRole === 'ADMIN'
                  ? 'bg-rose-700 hover:bg-rose-800 text-white shadow-rose-700/20'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
              }`}
            >
              <ShieldCheck size={15} />
              {isPromoting
                ? 'Processing...'
                : userRole === 'ADMIN'
                ? 'Remove Admin Role (एडमिन पद हटाएं)'
                : 'Promote to Admin (एडमिन बनाएं)'}
            </button>
          )}

          {/* Edit / Cancel Buttons */}
          {!isEditing ? (
            canUpdate ? (
              <button
                onClick={handleStartEdit}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white shadow-sm shadow-teal-700/20 transition hover:bg-teal-800"
              >
                <Edit3 size={15} />
                Edit / Update User
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800">
                <ShieldAlert size={15} />
                <span>Read Only (Update Permission Required)</span>
              </div>
            )
          ) : (
            <button
              onClick={handleCancelEdit}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
            >
              <X size={15} />
              Cancel Edit
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <form onSubmit={handleSaveUser} className="space-y-6">
        {/* Profile Card Banner */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-teal-900 via-teal-800 to-emerald-800 p-6 text-white">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-5">
                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-white/10 text-3xl font-black text-amber-300 backdrop-blur-xs border border-white/20 shadow-inner">
                  {(isEditing ? formData.name : user.name)?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div>
                  <h2 className="text-2xl font-black">{isEditing ? formData.name : user.name}</h2>
                  <p className="text-sm text-teal-200 font-medium mt-0.5">
                    Father: {isEditing ? formData.fatherName : user.fatherName}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-teal-100 font-semibold">
                    <span className="flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-lg">
                      <Hash size={14} /> {user.regId}
                    </span>
                    <span className="flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-lg">
                      <Calendar size={14} /> Registered: {user.registrationDate}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:min-w-[340px]">
                <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs border border-white/10">
                  <p className="text-xs text-teal-200 font-medium">Family Members</p>
                  <p className="mt-1 text-xl font-black">{familyMembers.length}</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs border border-white/10">
                  <p className="text-xs text-teal-200 font-medium">Registration Fee</p>
                  <p className="mt-1 text-xl font-black">₹{isEditing ? formData.feeAmount : user.feeAmount}</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs border border-white/10">
                  <p className="text-xs text-teal-200 font-medium">Certificate</p>
                  <p className="mt-1 text-sm font-black">
                    {(isEditing ? formData.certificateDownloaded : user.certificateDownloaded)
                      ? `Downloaded${user.certificateDownloadCount ? ` (${user.certificateDownloadCount}x)` : ''}`
                      : 'Not Downloaded'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 0. MULTI-TIER VERIFICATION PIPELINE */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <SectionHeader
            icon={ShieldCheck}
            title={isHi ? 'आवेदन सत्यापन स्थिति (तहसील → जिला → सुपर एडमिन)' : 'Verification Pipeline (Tehsil → District → Super Admin)'}
            description={
              isHi
                ? 'प्रत्येक स्तर पर सत्यापन विवरण एवं टिप्पणी'
                : 'Sequential approval progress across Tehsil, District, and Super Admin'
            }
            action={
              <div className="flex flex-wrap items-center gap-2">
                {canActorVerifyUser(role, user) && (
                  <button
                    type="button"
                    onClick={() =>
                      promptAndExecuteVerification({
                        user,
                        action: 'VERIFY',
                        actorRole: role,
                        isHi,
                        onSuccess: (updated) => setUser(updated),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 transition"
                  >
                    <CheckCircle2 size={14} />
                    {t.verifyAction}
                  </button>
                )}
                {canActorRejectUser(role, user) && (
                  <button
                    type="button"
                    onClick={() =>
                      promptAndExecuteVerification({
                        user,
                        action: 'REJECT',
                        actorRole: role,
                        isHi,
                        onSuccess: (updated) => setUser(updated),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-extrabold text-rose-700 hover:bg-rose-100 transition"
                  >
                    <AlertCircle size={14} />
                    {t.rejectAction}
                  </button>
                )}
                {role === 'SUPERADMIN' && user.verificationStage === 'REJECTED' && (
                  <button
                    type="button"
                    onClick={() =>
                      promptAndExecuteVerification({
                        user,
                        action: 'REOPEN',
                        actorRole: role,
                        isHi,
                        onSuccess: (updated) => setUser(updated),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-800 hover:bg-amber-100 transition"
                  >
                    {t.reopenAction}
                  </button>
                )}
              </div>
            }
          />
          <VerificationTimeline user={user} />
        </section>

        {/* 1. BASIC INFORMATION */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <SectionHeader
            icon={User}
            title="Basic Information"
            description="Personal identification details of the registered user"
          />

          {!isEditing ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <DetailItem icon={User} label="Full Name" value={user.name} />
              <DetailItem icon={User} label="Father's Name" value={user.fatherName} />
              <DetailItem label="Caste" value={user.caste} />
              <DetailItem label="Gotra" value={user.gotra} />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Father's Name *</label>
                <input
                  type="text"
                  required
                  value={formData.fatherName || ''}
                  onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Caste</label>
                <input
                  type="text"
                  value={formData.caste || ''}
                  onChange={(e) => setFormData({ ...formData, caste: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Gotra</label>
                <input
                  type="text"
                  value={formData.gotra || ''}
                  onChange={(e) => setFormData({ ...formData, gotra: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
            </div>
          )}
        </section>

        {/* 2. CONTACT INFORMATION */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <SectionHeader
            icon={Phone}
            title="Contact Information"
            description="Mobile number and email address"
          />

          {!isEditing ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailItem
                icon={Phone}
                label="Mobile Number"
                value={user.mobile || familyMembers.find((m) => m.mobile)?.mobile}
              />
              <DetailItem icon={Mail} label="Email Address" value={user.email} />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  placeholder="10 अंकों का मोबाइल नंबर"
                  value={formData.mobile || ''}
                  onChange={(e) => setFormData({ ...formData, mobile: sanitizeMobile(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: sanitizeEmail(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
            </div>
          )}
        </section>

        {/* 3. ADDRESS INFORMATION */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <SectionHeader
            icon={MapPin}
            title="Address Information"
            description="Residential Location & Regional details"
          />

          {!isEditing ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <DetailItem label="Village" value={user.village} />
              <DetailItem label="Tehsil" value={user.tehsil} />
              <DetailItem label="District" value={user.district} />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Village</label>
                <input
                  type="text"
                  value={formData.village || ''}
                  onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tehsil</label>
                <input
                  type="text"
                  value={formData.tehsil || ''}
                  onChange={(e) => setFormData({ ...formData, tehsil: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">District</label>
                <input
                  type="text"
                  value={formData.district || ''}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
            </div>
          )}
        </section>

        {/* 4. REGISTRATION & PAYMENT DETAILS */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <SectionHeader
            icon={CreditCard}
            title="Registration & Payment Details"
            description="System registration metadata, status and fee tracking"
            action={
              !isEditing && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCertModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-100 transition"
                  >
                    <Award size={15} className="text-teal-700" />
                    Preview Certificate
                  </button>
                  <button
                    type="button"
                    disabled={downloadingCert}
                    onClick={handleDirectCertificateDownload}
                    className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold transition disabled:opacity-60 ${
                      isPaid
                        ? 'bg-teal-700 text-white shadow-xs hover:bg-teal-800'
                        : 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    {isPaid ? <Download size={15} /> : <LockKeyhole size={15} />}
                    {downloadingCert
                      ? t.downloading
                      : isPaid
                        ? 'Download PDF'
                        : 'Locked (Unpaid)'}
                  </button>
                </div>
              )
            }
          />

          {!isEditing ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <DetailItem icon={Hash} label="Registration ID" value={user.regId} />
              <DetailItem icon={Calendar} label="Registration Date" value={user.registrationDate} />
              <DetailItem label="Family ID" value={user.familyId} />
              <DetailItem label="User System ID" value={user.id} />
              <DetailItem icon={IndianRupee} label="Fee Amount" value={`₹${user.feeAmount}`} />
              <DetailItem
                icon={CreditCard}
                label="Payment Status"
                value={
                  <span className={user.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'}>
                    {user.paymentStatus === 'paid' ? 'Paid (भुगतान पूरा)' : 'Unpaid (बकाया)'}
                  </span>
                }
              />
              <DetailItem
                icon={CheckCircle2}
                label="Account Status"
                value={<span className="capitalize">{user.status}</span>}
              />
              <DetailItem
                label="Certificate Status"
                value={user.certificateDownloaded ? 'Downloaded (डाउनलोड हुआ)' : 'Not Downloaded (लंबित)'}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Registration ID</label>
                <input
                  type="text"
                  disabled
                  value={formData.regId || ''}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-bold text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Family ID</label>
                <input
                  type="text"
                  value={formData.familyId || ''}
                  onChange={(e) => setFormData({ ...formData, familyId: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Fee Amount (₹)</label>
                <input
                  type="number"
                  value={formData.feeAmount ?? 500}
                  onChange={(e) => setFormData({ ...formData, feeAmount: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Status</label>
                <select
                  value={formData.paymentStatus || 'unpaid'}
                  onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value as 'paid' | 'unpaid' })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-800 outline-none focus:border-teal-700"
                >
                  <option value="paid">Paid (भुगतानकर्ता)</option>
                  <option value="unpaid">Unpaid (बकाया)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Account Status</label>
                <select
                  value={formData.status || 'active'}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-800 outline-none focus:border-teal-700"
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Certificate Downloaded</label>
                <select
                  value={formData.certificateDownloaded ? 'true' : 'false'}
                  onChange={(e) => setFormData({ ...formData, certificateDownloaded: e.target.value === 'true' })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-800 outline-none focus:border-teal-700"
                >
                  <option value="true">Downloaded (हां)</option>
                  <option value="false">Not Downloaded (नहीं)</option>
                </select>
              </div>
            </div>
          )}
        </section>

        {/* 5. FAMILY MEMBERS SECTION */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <SectionHeader
            icon={Users}
            title="Family Members"
            description="Complete listing of all registered family members and dependents"
            count={familyMembers.length}
            action={
              canUpdate && (
                <button
                  type="button"
                  onClick={handleOpenAddMember}
                  className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-teal-800 transition"
                >
                  <Plus size={16} />
                  Add Family Member
                </button>
              )
            }
          />

          {/* FAMILY MEMBER EDITOR FORM (WHEN ADDING OR EDITING A MEMBER) */}
          {canUpdate && editingMemberIndex !== null && (
            <div className="mb-6 rounded-3xl border-2 border-teal-600 bg-teal-50/40 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-teal-200 pb-3">
                <h3 className="text-sm font-extrabold text-teal-950">
                  {editingMemberIndex === -1 ? 'Add New Family Member' : `Edit Family Member #${editingMemberIndex + 1}`}
                </h3>
                <button
                  type="button"
                  onClick={resetMemberForm}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900"
                >
                  Close Form
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Name, Address & Gotra *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. शिवम कुमार, विजय नगर इंदौर, सूर्यवंशी"
                    value={memberForm.nameAddressGotra}
                    onChange={(e) => setMemberForm({ ...memberForm, nameAddressGotra: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Age *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    placeholder="e.g. 28"
                    value={memberForm.age}
                    onChange={(e) => setMemberForm({ ...memberForm, age: sanitizeAge(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                  <select
                    value={memberForm.gender}
                    onChange={(e) => setMemberForm({ ...memberForm, gender: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white font-semibold"
                  >
                    <option value="पुरुष">पुरुष (Male)</option>
                    <option value="महिला">महिला (Female)</option>
                    <option value="अन्य">अन्य (Other)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Education</label>
                  <input
                    type="text"
                    placeholder="e.g. बी.टेक / स्नातक"
                    value={memberForm.education}
                    onChange={(e) => setMemberForm({ ...memberForm, education: sanitizeText(e.target.value, 100) })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Occupation</label>
                  <input
                    type="text"
                    placeholder="e.g. सॉफ्टवेयर इंजीनियर / व्यापार"
                    value={memberForm.occupation}
                    onChange={(e) => setMemberForm({ ...memberForm, occupation: sanitizeText(e.target.value, 100) })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Annual Income</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="e.g. 600000"
                    value={memberForm.income}
                    onChange={(e) => setMemberForm({ ...memberForm, income: sanitizeDigits(e.target.value, 10) })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Marital Status</label>
                  <select
                    value={memberForm.maritalStatus}
                    onChange={(e) => setMemberForm({ ...memberForm, maritalStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white font-semibold"
                  >
                    <option value="अविवाहित">अविवाहित (Unmarried)</option>
                    <option value="विवाहित">विवाहित (Married)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10 digit mobile"
                    value={memberForm.mobile}
                    onChange={(e) => setMemberForm({ ...memberForm, mobile: sanitizeMobile(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Relation with Head (मुखिया से संबंध)
                  </label>
                  <input
                    type="text"
                    list="admin-relation-to-head-options"
                    placeholder="e.g. स्वयं, पुत्र, पुत्री, पत्नी"
                    value={memberForm.relationToHead || ''}
                    onChange={(e) => setMemberForm({ ...memberForm, relationToHead: sanitizeText(e.target.value, 100) })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white"
                  />
                  <datalist id="admin-relation-to-head-options">
                    <option value="स्वयं" />
                    <option value="पति" />
                    <option value="पत्नी" />
                    <option value="पुत्र" />
                    <option value="पुत्री" />
                    <option value="पिता" />
                    <option value="माता" />
                    <option value="भाई" />
                    <option value="बहन" />
                    <option value="पुत्रवधू" />
                    <option value="दामाद" />
                    <option value="पोता" />
                    <option value="पोती" />
                    <option value="दादा" />
                    <option value="दादी" />
                  </datalist>
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Additional Details</label>
                  <input
                    type="text"
                    placeholder="e.g. मुख्य आवेदक / पिता / संबंध"
                    value={memberForm.details}
                    onChange={(e) => setMemberForm({ ...memberForm, details: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-700 bg-white"
                  />
                </div>

                {/* Photo Upload Input */}
                <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <label className="block text-xs font-bold text-slate-700 mb-2">Member Photo</label>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    {memberForm.photo ? (
                      <img
                        src={memberForm.photo}
                        alt="Member"
                        className="h-24 w-24 rounded-2xl object-cover border border-slate-200 shadow-xs"
                      />
                    ) : (
                      <div className="grid h-24 w-24 place-items-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-400">
                        <ImageIcon size={32} />
                      </div>
                    )}
                    <div>
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-200">
                        <Upload size={14} />
                        {memberForm.photo ? 'Change Photo' : 'Upload Photo'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleMemberPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <p className="mt-1 text-[11px] text-slate-500">Formats: JPG, PNG, WEBP (Max 5MB)</p>
                      {memberForm.photo && (
                        <button
                          type="button"
                          onClick={() => setMemberForm({ ...memberForm, photo: null })}
                          className="mt-1 text-[11px] font-bold text-rose-600 hover:underline block"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-teal-200">
                <button
                  type="button"
                  onClick={resetMemberForm}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveMember}
                  className="rounded-xl bg-teal-700 px-5 py-2 text-xs font-extrabold text-white hover:bg-teal-800 shadow-xs"
                >
                  {editingMemberIndex === -1 ? 'Save New Member' : 'Update Member Details'}
                </button>
              </div>
            </div>
          )}

          {/* DISPLAYING MEMBERS LIST */}
          {familyMembers.length > 0 ? (
            <div className="space-y-6">
              {familyMembers.map((member, index) => (
                <article
                  key={member.id || index}
                  className="overflow-hidden rounded-3xl border border-slate-200 bg-white transition hover:border-slate-300 shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 place-items-center rounded-xl bg-teal-700 text-xs font-black text-white">
                        {index + 1}
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {member.nameAddressGotra ? member.nameAddressGotra.split(',')[0] : `Family Member ${index + 1}`}
                        </h3>
                        <p className="text-xs text-slate-500 font-semibold">Member ID: {member.id}</p>
                      </div>
                    </div>

                    {canUpdate && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditMember(index)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-50"
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(index)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[140px_1fr]">
                      {/* Photo Display */}
                      <div className="flex justify-center lg:block">
                        {member.photo ? (
                          <img
                            src={member.photo}
                            alt={member.nameAddressGotra}
                            className="h-32 w-32 rounded-2xl border border-slate-200 object-cover shadow-sm"
                          />
                        ) : (
                          <div className="grid h-32 w-32 place-items-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-400">
                            <User size={40} />
                          </div>
                        )}
                      </div>

                      {/* Member Fields Grid */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <DetailItem icon={User} label="Name / Address / Gotra" value={member.nameAddressGotra} />
                        <DetailItem label="Age" value={member.age ? `${member.age} Years` : '-'} />
                        <DetailItem label="Gender" value={member.gender} />
                        <DetailItem icon={GraduationCap} label="Education" value={member.education} />
                        <DetailItem icon={Briefcase} label="Occupation" value={member.occupation} />
                        <DetailItem icon={IndianRupee} label="Income" value={member.income ? `₹${member.income}` : '-'} />
                        <DetailItem icon={Heart} label="Marital Status" value={member.maritalStatus} />
                        <DetailItem icon={Users} label="Relation with Head" value={member.relationToHead} />
                        <DetailItem icon={Phone} label="Mobile Number" value={member.mobile} />
                        <DetailItem label="Member ID" value={member.id} />
                      </div>
                    </div>

                    {member.details && (
                      <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                          Additional Details
                        </p>
                        <p className="text-sm font-semibold text-slate-800">{member.details}</p>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border-2 border-dashed border-slate-200 py-12 text-center">
              <Users size={44} className="mx-auto mb-3 text-slate-300" />
              <p className="text-sm font-extrabold text-slate-600">No family members registered</p>
              {canUpdate && (
                <button
                  type="button"
                  onClick={handleOpenAddMember}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-800"
                >
                  <Plus size={14} /> Add First Family Member
                </button>
              )}
            </div>
          )}
        </section>

        {/* Save Bar when editing */}
        {isEditing && (
          <div className="sticky bottom-4 z-40 flex items-center justify-between rounded-3xl border border-teal-200 bg-white/95 p-4 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
              <ShieldCheck size={18} className="text-teal-700" />
              <span>Editing user details. Click save to persist changes.</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCancelEdit}
                className="rounded-2xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-6 py-2.5 text-sm font-black text-white shadow-lg shadow-teal-700/20 hover:bg-teal-800 disabled:opacity-50"
              >
                <Save size={18} />
                {saving ? 'Saving Changes...' : 'Save User Changes'}
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Offscreen certificate template for 1-click PDF download */}
      {isPaid && (
        <div
          className="fixed -left-[10000px] top-0 w-[1123px] pointer-events-none"
          aria-hidden="true"
        >
          <CertificateCard
            certificateRef={hiddenCertRef}
            data={certData}
            t={t}
          />
        </div>
      )}

      {/* Certificate Preview & Download Modal */}
      <CertificatePreviewModal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        certData={certData}
        targetId={user.id || user.regId}
        isPaid={isPaid}
        paymentStatus={user.paymentStatus}
        onDownloaded={handleCertRecorded}
      />
    </div>
  );
};