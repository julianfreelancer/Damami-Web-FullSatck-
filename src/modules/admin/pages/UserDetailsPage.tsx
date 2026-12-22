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
    <div className="min-w-0 py-1">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
        {Icon && <Icon size={12} className="text-primary shrink-0" />}
        <span className="truncate">{label}</span>
      </div>
      <div className="break-words text-xs font-bold text-slate-900 mt-0.5">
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
    <div className="mb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-100">
      <div className="flex items-center gap-2.5">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <Icon size={17} />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-slate-900">{title}</h2>
          {description && <p className="text-[11px] font-medium text-slate-500">{description}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {typeof count === 'number' && (
          <span className="rounded-full bg-teal-100/80 px-2.5 py-0.5 text-[11px] font-extrabold text-teal-900">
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
    <div className="max-w-7xl mx-auto space-y-4 pb-12">
      {/* Header Bar */}
      <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <button
            onClick={() => navigate(-1)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 hover:text-slate-950 shadow-2xs"
            title="Go Back"
          >
            <ArrowLeft size={16} />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] whitespace-nowrap">
              <span className="font-bold uppercase tracking-wider text-primary">
                {role === 'SUPERADMIN'
                  ? 'Super Admin Portal'
                  : role === 'TEHSIL_ADMIN'
                    ? 'Tehsil Admin Portal'
                    : role === 'DISTRICT_ADMIN'
                      ? 'District Admin Portal'
                      : 'Admin Portal'}
              </span>
              <span className="text-slate-300">/</span>
              <span className="font-medium text-slate-500">
                User Management
              </span>
            </div>
            <h1 className="text-lg font-black text-slate-900 tracking-tight leading-tight whitespace-nowrap">
              {isEditing ? 'Update User Details' : 'User Profile Details'}
            </h1>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Certificate Preview Action */}
          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsCertModalOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <Eye size={13} className="text-primary" />
              Preview Certificate
            </button>
          )}

          {/* Super Admin Promotion Action Button */}
          {role === 'SUPERADMIN' && (
            <button
              type="button"
              disabled={isPromoting}
              onClick={handleToggleAdminRole}
              className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-bold shadow-2xs transition disabled:opacity-50 ${
                userRole === 'ADMIN'
                  ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
              }`}
            >
              <ShieldCheck size={13} />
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
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-3 text-[11px] font-bold text-white shadow-2xs transition hover:bg-teal-800"
              >
                <Edit3 size={13} />
                Edit / Update User
              </button>
            ) : (
              <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-bold text-amber-800">
                <ShieldAlert size={13} />
                <span>Read Only (Update Permission Required)</span>
              </div>
            )
          ) : (
            <button
              onClick={handleCancelEdit}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
            >
              <X size={13} />
              Cancel Edit
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <form onSubmit={handleSaveUser} className="space-y-4">
        {/* Profile Card Banner */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="bg-primary px-5 py-4 text-white">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-xl font-black text-primary ring-2 ring-white/25 shadow-sm">
                    {(isEditing ? formData.name : user.name)?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-primary">
                    <CheckCircle2 size={11} />
                  </span>
                </div>
                <div>
                  <h2 className="text-lg font-black tracking-tight">{isEditing ? formData.name : user.name}</h2>
                  <p className="text-xs text-teal-100 font-medium">
                    Father: {isEditing ? formData.fatherName : user.fatherName || '-'}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-teal-50 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Hash size={12} className="text-teal-200" /> {user.regId}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={12} className="text-teal-200" /> Registered: {user.registrationDate}
                    </span>
                    {(user.district || user.tehsil) && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} className="text-teal-200" /> {[user.tehsil, user.district].filter(Boolean).join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-white/15 rounded-xl bg-white/10 border border-white/15 lg:min-w-[330px]">
                <div className="px-3 py-2 text-center">
                  <p className="text-[10px] text-teal-100 font-medium">Family Members</p>
                  <p className="text-base font-black mt-0.5">{familyMembers.length}</p>
                </div>
                <div className="px-3 py-2 text-center">
                  <p className="text-[10px] text-teal-100 font-medium">Registration Fee</p>
                  <p className="text-base font-black mt-0.5">₹{isEditing ? formData.feeAmount : user.feeAmount}</p>
                </div>
                <div className="px-3 py-2 text-center">
                  <p className="text-[10px] text-teal-100 font-medium">Certificate</p>
                  <p className="text-xs font-bold mt-1 leading-tight">
                    {(isEditing ? formData.certificateDownloaded : user.certificateDownloaded)
                      ? `Downloaded${user.certificateDownloadCount ? ` (${user.certificateDownloadCount}x)` : ''}`
                      : 'Not Downloaded'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 border-t border-slate-200/80 px-5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <VerificationStageBadge stage={user.verificationStage} />
              <StatusBadge type={isActive ? 'success' : 'default'}>
                Status: {isEditing ? formData.status : user.status}
              </StatusBadge>
              <StatusBadge type={isPaid ? 'success' : 'warning'}>
                Payment: {isEditing ? formData.paymentStatus : user.paymentStatus}
              </StatusBadge>
            </div>
            <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">ID: {user.id}</span>
          </div>
        </div>

        {/* 0. MULTI-TIER VERIFICATION PIPELINE */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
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

        {/* UNIFIED USER DETAILS CARD */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs divide-y divide-slate-200/80">
          {/* 1. BASIC INFORMATION */}
          <section className="p-4 sm:p-5">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
              <User size={14} />
              Basic Information
            </h3>

            {!isEditing ? (
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
                <DetailItem icon={User} label="Full Name" value={user.name} />
                <DetailItem icon={User} label="Father's Name" value={user.fatherName} />
                <DetailItem label="Caste" value={user.caste} />
                <DetailItem label="Gotra" value={user.gotra} />
                <DetailItem
                  icon={Phone}
                  label="Mobile Number"
                  value={user.mobile || familyMembers.find((m) => m.mobile)?.mobile}
                />
                <DetailItem icon={Mail} label="Email Address" value={user.email} />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Father's Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.fatherName || ''}
                    onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Caste</label>
                  <input
                    type="text"
                    value={formData.caste || ''}
                    onChange={(e) => setFormData({ ...formData, caste: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gotra</label>
                  <input
                    type="text"
                    value={formData.gotra || ''}
                    onChange={(e) => setFormData({ ...formData, gotra: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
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
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: sanitizeEmail(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
              </div>
            )}
          </section>

          {/* 2. ADDRESS INFORMATION */}
          <section className="p-4 sm:p-5 bg-slate-50/30">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
              <MapPin size={14} />
              Address Information
            </h3>

            {!isEditing ? (
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
                <DetailItem label="Village" value={user.village} />
                <DetailItem label="Tehsil" value={user.tehsil} />
                <DetailItem label="District" value={user.district} />
                <DetailItem label="Family ID" value={user.familyId} />
                <DetailItem icon={Hash} label="Registration ID" value={user.regId} />
                <DetailItem icon={Calendar} label="Registration Date" value={user.registrationDate} />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Village</label>
                  <input
                    type="text"
                    value={formData.village || ''}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tehsil</label>
                  <input
                    type="text"
                    value={formData.tehsil || ''}
                    onChange={(e) => setFormData({ ...formData, tehsil: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">District</label>
                  <input
                    type="text"
                    value={formData.district || ''}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
              </div>
            )}
          </section>

          {/* 3. REGISTRATION & PAYMENT DETAILS */}
          <section className="p-4 sm:p-5">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
              <CreditCard size={14} />
              Registration & Payment Details
            </h3>

            {!isEditing ? (
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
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
                <DetailItem label="User System ID" value={<span className="font-mono text-[11px]">{user.id}</span>} />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
        </div>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-primary px-5 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 text-white">
                <Users size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold">Family Members</h2>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                    {familyMembers.length} {familyMembers.length === 1 ? 'Member' : 'Members'}
                  </span>
                </div>
                <p className="text-[11px] text-teal-100">
                  Complete listing of all registered family members and dependents
                </p>
              </div>
            </div>
            {canUpdate && (
              <button
                type="button"
                onClick={handleOpenAddMember}
                className="inline-flex items-center gap-1.5 rounded-full bg-white text-primary px-4 py-1.5 text-xs font-extrabold shadow-xs hover:bg-teal-50 transition"
              >
                <Plus size={14} />
                Add Family Member
              </button>
            )}
          </div>

          <div className="p-4">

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
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white">
              {familyMembers.map((member, index) => (
                <article
                  key={member.id || index}
                  className="p-3.5 transition hover:bg-teal-50/25"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        {member.photo ? (
                          <img
                            src={member.photo}
                            alt={member.nameAddressGotra}
                            className="h-12 w-12 rounded-full border-2 border-teal-100 object-cover shadow-2xs"
                          />
                        ) : (
                          <div className="grid h-12 w-12 place-items-center rounded-full border-2 border-teal-100 bg-teal-50 text-teal-700">
                            <User size={22} />
                          </div>
                        )}
                        <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-black text-white ring-2 ring-white">
                          {index + 1}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-slate-900 truncate">
                          {member.nameAddressGotra ? member.nameAddressGotra.split(',')[0] : `Family Member ${index + 1}`}
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-500">
                          {member.relationToHead || 'Member'} • ID: {member.id}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1 lg:max-w-2xl">
                      <div className="flex items-center gap-2 text-xs">
                        <User size={13} className="text-teal-700 shrink-0" />
                        <div>
                          <p className="text-[10px] text-slate-400 font-semibold">Age / Gender</p>
                          <p className="font-bold text-slate-800">{member.age ? `${member.age} Yrs` : '-'} • {member.gender || '-'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <GraduationCap size={13} className="text-teal-700 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] text-slate-400 font-semibold">Education</p>
                          <p className="font-bold text-slate-800 truncate">{member.education || '-'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <Briefcase size={13} className="text-teal-700 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] text-slate-400 font-semibold">Occupation</p>
                          <p className="font-bold text-slate-800 truncate">{member.occupation || '-'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <Phone size={13} className="text-teal-700 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] text-slate-400 font-semibold">Mobile</p>
                          <p className="font-bold text-slate-800 truncate">{member.mobile || '-'}</p>
                        </div>
                      </div>
                    </div>

                    {canUpdate && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditMember(index)}
                          title="Edit"
                          className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50/70 px-3 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100 transition"
                        >
                          <Edit3 size={12} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(index)}
                          title="Remove"
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50/70 px-3 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition"
                        >
                          <Trash2 size={12} />
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {(member.maritalStatus || member.income || member.details || member.nameAddressGotra) && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                      <span><strong>Name / Address / Gotra:</strong> {member.nameAddressGotra || '-'}</span>
                      <span><strong>Marital Status:</strong> {member.maritalStatus || '-'}</span>
                      <span><strong>Income:</strong> {member.income ? `₹${member.income}` : '-'}</span>
                      {member.details && <span><strong>Additional Details:</strong> {member.details}</span>}
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 py-10 text-center">
              <Users size={40} className="mx-auto mb-2.5 text-slate-300" />
              <p className="text-sm font-extrabold text-slate-600">No family members registered</p>
              {canUpdate && (
                <button
                  type="button"
                  onClick={handleOpenAddMember}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-teal-800"
                >
                  <Plus size={14} /> Add First Family Member
                </button>
              )}
            </div>
          )}
          </div>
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