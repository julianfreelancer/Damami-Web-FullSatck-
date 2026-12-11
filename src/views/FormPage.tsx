import { type ChangeEvent, type FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Eye,
  ImagePlus,
  Plus,
  Save,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from '@/lib/router';
import { useLanguage } from '../contexts/LanguageContext';
import { userApi } from '../api/user.api';
import { LocationSelectGroup } from '../components/LocationSelectGroup';
import { showAlert } from '../utils/alert';
import { memberZodSchema, applicationZodSchema } from '../schemas/form.schema';
import { uploadApi } from '../api/upload.api';
import { sanitizeMobile, sanitizeAge, sanitizeDigits, sanitizeAlphanumeric, sanitizeText } from '../utils/sanitize';

type Member = {
  nameAddressGotra: string;
  age: string;
  gender: string;
  education: string;
  occupation: string;
  income: string;
  maritalStatus: string;
  relationToHead: string;
  mobile: string;
  details: string;
  photo: string | null;
  photoFile?: File | null;
};

type ViewMode = 'form' | 'review';

const getGenderOptions = (lang: string) => [
  { label: lang === 'hi' ? '-- लिंग चुनें --' : '-- Select Gender --', value: '' },
  { label: lang === 'hi' ? 'पुरुष' : 'Male', value: 'पुरुष' },
  { label: lang === 'hi' ? 'महिला' : 'Female', value: 'महिला' },
  { label: lang === 'hi' ? 'अन्य' : 'Other', value: 'अन्य' },
];

const getMaritalStatusOptions = (lang: string) => [
  { label: lang === 'hi' ? '-- वैवाहिक स्थिति चुनें --' : '-- Select Marital Status --', value: '' },
  { label: lang === 'hi' ? 'विवाहित' : 'Married', value: 'विवाहित' },
  { label: lang === 'hi' ? 'अविवाहित' : 'Unmarried', value: 'अविवाहित' },
  { label: lang === 'hi' ? 'तलाकशुदा' : 'Divorced', value: 'तलाकशुदा' },
  { label: lang === 'hi' ? 'विधवा / विधुर' : 'Widowed', value: 'विधवा / विधुर' },
  { label: lang === 'hi' ? 'अन्य' : 'Other', value: 'अन्य' },
];

const getRelationToHeadOptions = (lang: string) => [
  { label: lang === 'hi' ? '-- मुखिया से संबंध चुनें --' : '-- Select Relation with Head --', value: '' },
  { label: lang === 'hi' ? 'स्वयं (मुखिया)' : 'Self (Head)', value: 'स्वयं' },
  { label: lang === 'hi' ? 'पति' : 'Husband', value: 'पति' },
  { label: lang === 'hi' ? 'पत्नी' : 'Wife', value: 'पत्नी' },
  { label: lang === 'hi' ? 'पुत्र' : 'Son', value: 'पुत्र' },
  { label: lang === 'hi' ? 'पुत्री' : 'Daughter', value: 'पुत्री' },
  { label: lang === 'hi' ? 'पिता' : 'Father', value: 'पिता' },
  { label: lang === 'hi' ? 'माता' : 'Mother', value: 'माता' },
  { label: lang === 'hi' ? 'भाई' : 'Brother', value: 'भाई' },
  { label: lang === 'hi' ? 'बहन' : 'Sister', value: 'बहन' },
  { label: lang === 'hi' ? 'पुत्रवधू (बहू)' : 'Daughter-in-law', value: 'पुत्रवधू' },
  { label: lang === 'hi' ? 'दामाद' : 'Son-in-law', value: 'दामाद' },
  { label: lang === 'hi' ? 'पोता' : 'Grandson', value: 'पोता' },
  { label: lang === 'hi' ? 'पोती' : 'Granddaughter', value: 'पोती' },
  { label: lang === 'hi' ? 'दादा' : 'Grandfather', value: 'दादा' },
  { label: lang === 'hi' ? 'दादी' : 'Grandmother', value: 'दादी' },
];

const createMember = (): Member => ({
  nameAddressGotra: '',
  age: '',
  gender: '',
  education: '',
  occupation: '',
  income: '',
  maritalStatus: '',
  relationToHead: '',
  mobile: '',
  details: '',
  photo: null,
  photoFile: null,
});

export default function FormPage() {
  const navigate = useNavigate();
  const { language, t } = useLanguage();

  const [viewMode, setViewMode] = useState<ViewMode>('form');

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showDeclarationModal, setShowDeclarationModal] = useState(false);
  const [declarationChecked, setDeclarationChecked] = useState(false);

  // Toggle member form: open only when user clicks "Add Member" or "Edit"
  const [isMemberFormOpen, setIsMemberFormOpen] = useState(false);
  const [isCustomRelation, setIsCustomRelation] = useState(false);

  // Current member being filled/edited in form
  const [currentMember, setCurrentMember] = useState<Member>(createMember());

  // All successfully saved members (no limit)
  const [members, setMembers] = useState<Member[]>([]);

  // null = adding new member, number = editing existing member
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const [form, setForm] = useState({
    name: '',
    father: '',
    caste: 'दमामी',
    gotra: '',
    mobile: '',
    village: '',
    tehsil: '',
    district: '',
    familyId: '',
    fee: '500',
    place: 'इंदौर',
    date: new Date().toISOString().split('T')[0],
  });

  const [signature, setSignature] = useState<string | null>(null);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);

  const updateForm = (key: keyof typeof form, value: string) => {
    let sanitizedVal = value;
    if (key === 'fee') {
      sanitizedVal = sanitizeDigits(value, 6);
    } else if (key === 'mobile') {
      sanitizedVal = sanitizeMobile(value);
    } else if (key === 'familyId') {
      sanitizedVal = sanitizeAlphanumeric(value, 30);
    } else if (key === 'name' || key === 'father' || key === 'gotra' || key === 'caste') {
      sanitizedVal = sanitizeText(value, 100);
    }
    setForm((prev) => ({
      ...prev,
      [key]: sanitizedVal,
    }));
  };

  const [memberErrors, setMemberErrors] = useState<Record<string, string>>({});
  const [memberTouched, setMemberTouched] = useState<Record<string, boolean>>({});

  const validateSingleMemberField = (key: string, value: string): string => {
    const val = value.trim();
    switch (key) {
      case 'nameAddressGotra':
        if (!val) return 'नाम, पता एवं गोत्र दर्ज करना आवश्यक है (Name & Gotra is required)';
        if (val.length < 2) return 'नाम कम से कम 2 अक्षरों का होना चाहिए (At least 2 characters)';
        return '';

      case 'age':
        if (!val) return 'उम्र दर्ज करना आवश्यक है (Age is required)';
        if (!/^\d+$/.test(val)) return 'उम्र केवल एक मान्य संख्या (अंक) होनी चाहिए (Numbers only, e.g. 25)';
        const num = parseInt(val, 10);
        if (isNaN(num) || num < 1 || num > 120) {
          return 'उम्र 1 से 120 वर्ष के बीच होनी चाहिए (Age must be between 1 and 120)';
        }
        return '';

      case 'gender':
        if (!val) return 'कृपया लिंग का चयन करें (Please select gender)';
        return '';

      case 'mobile':
        if (!val) return '';
        if (!/^\d+$/.test(val)) return 'मोबाइल नंबर केवल अंक होना चाहिए (Numbers only)';
        if (!/^[6-9]/.test(val)) return 'मोबाइल नंबर 6, 7, 8 या 9 से शुरू होना चाहिए';
        if (val.length !== 10) return `मोबाइल नंबर पूरे 10 अंकों का होना चाहिए (${val.length}/10 अंक)`;
        return '';

      case 'income':
        if (val && !/^\d+$/.test(val)) return 'वार्षिक आय केवल अंकों में होनी चाहिए (Numbers only)';
        return '';

      default:
        return '';
    }
  };

  const handleBlurMemberField = (key: keyof Omit<Member, 'photo' | 'photoFile'>) => {
    setMemberTouched((prev) => ({ ...prev, [key]: true }));
    const err = validateSingleMemberField(key, currentMember[key] || '');
    setMemberErrors((prev) => ({ ...prev, [key]: err }));
  };

  const updateCurrentMember = (
    key: keyof Omit<Member, 'photo' | 'photoFile'>,
    value: string,
  ) => {
    setCurrentMember((prev) => ({
      ...prev,
      [key]: value,
    }));
    setMemberTouched((prev) => ({ ...prev, [key]: true }));
    const err = validateSingleMemberField(key, value);
    setMemberErrors((prev) => ({
      ...prev,
      [key]: err,
    }));
  };

  const resetMemberForm = () => {
    setCurrentMember(createMember());
    setEditingIndex(null);
    setIsCustomRelation(false);
    setMemberErrors({});
    setMemberTouched({});
  };

  const validateMember = () => {
    const touched: Record<string, boolean> = {
      nameAddressGotra: true,
      age: true,
      gender: true,
      mobile: true,
    };
    setMemberTouched((prev) => ({ ...prev, ...touched }));

    const newErrors: Record<string, string> = {
      nameAddressGotra: validateSingleMemberField('nameAddressGotra', currentMember.nameAddressGotra),
      age: validateSingleMemberField('age', currentMember.age),
      gender: validateSingleMemberField('gender', currentMember.gender),
      mobile: validateSingleMemberField('mobile', currentMember.mobile),
    };
    setMemberErrors((prev) => ({ ...prev, ...newErrors }));

    const hasError = Object.values(newErrors).some((err) => Boolean(err));
    if (hasError) {
      return false;
    }

    const result = memberZodSchema.safeParse(currentMember);
    if (!result.success) {
      const issue = result.error.issues[0];
      const fieldPath = issue.path[0] ? String(issue.path[0]) : 'nameAddressGotra';
      setMemberErrors((prev) => ({ ...prev, [fieldPath]: issue.message }));
      return false;
    }

    return true;
  };

  /**
   * Save current member into local members array
   * (No SweetAlert, auto-closes member form)
   */
  const handleSaveCurrentMember = () => {
    if (!validateMember()) return;

    if (editingIndex !== null) {
      setMembers((prev) =>
        prev.map((member, index) =>
          index === editingIndex ? currentMember : member,
        ),
      );
      resetMemberForm();
      setIsMemberFormOpen(false);
      return;
    }

    setMembers((prev) => [...prev, currentMember]);
    resetMemberForm();
    setIsMemberFormOpen(false);
  };

  /**
   * Open form to enter a new family member
   */
  const handleAddNewMemberClick = () => {
    resetMemberForm();
    setIsMemberFormOpen(true);
    setTimeout(() => {
      const formSection = document.getElementById('family-member-form-section');
      if (formSection) {
        formSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  /**
   * Open member for editing
   */
  const handleEditMember = (index: number) => {
    const member = members[index];
    if (!member) return;

    const presetValues = getRelationToHeadOptions(language)
      .map((opt) => opt.value)
      .filter(Boolean);
    setIsCustomRelation(
      Boolean(member.relationToHead && !presetValues.includes(member.relationToHead)),
    );
    setCurrentMember(member);
    setEditingIndex(index);
    setMemberErrors({});
    setMemberTouched({});
    setIsMemberFormOpen(true);
    setViewMode('form');

    setTimeout(() => {
      const formSection = document.getElementById('family-member-form-section');
      if (formSection) {
        formSection.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 50);
  };

  /**
   * Delete member from list (no popup)
   */
  const handleDeleteMember = (index: number) => {
    setMembers((prev) => prev.filter((_, i) => i !== index));
    if (editingIndex === index) {
      resetMemberForm();
      setIsMemberFormOpen(false);
    }
  };

  /**
   * Navigate to preview page / step
   */
  const handlePreview = () => {
    const hasCurrentMemberData = Object.entries(currentMember).some(
      ([key, value]) => {
        if (key === 'photo' || key === 'photoFile') return Boolean(value);
        return typeof value === 'string' && value.trim().length > 0;
      },
    );

    if (hasCurrentMemberData) {
      showAlert.warning(language === 'hi' ? 'ध्यान दें' : 'Attention', t.saveMemberAlert);
      return;
    }

    if (members.length === 0) {
      setIsMemberFormOpen(true);
      showAlert.warning(language === 'hi' ? 'ध्यान दें' : 'Attention', t.addAtLeastOneMember);
      return;
    }

    setDeclarationChecked(false);
    setShowDeclarationModal(true);
  };

  const handleConfirmDeclarationAndNext = () => {
    if (!declarationChecked) return;
    setShowDeclarationModal(false);
    setViewMode('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /**
   * Member photo selection - stores file locally, zero immediate API call, zero SweetAlert
   */
  const onMemberPhoto = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      setCurrentMember((prev) => ({
        ...prev,
        photo: String(reader.result),
        photoFile: file,
      }));
    };
    reader.readAsDataURL(file);
  };

  const removeMemberPhoto = () => {
    setCurrentMember((prev) => ({
      ...prev,
      photo: null,
      photoFile: null,
    }));
  };

  /**
   * Signature selection - stores file locally, zero immediate API call, zero SweetAlert
   */
  const onSignatureUpload = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      setSignature(String(reader.result));
      setSignatureFile(file);
    };
    reader.readAsDataURL(file);
  };

  const removeSignature = () => {
    setSignature(null);
    setSignatureFile(null);
  };

  /**
   * Final submit with strict Zod validation:
   * Uploads signature & member images all at once, then submits form
   */
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (viewMode === 'form') {
      if (members.length === 0) {
        setIsMemberFormOpen(true);
        showAlert.warning('ध्यान दें', t.addAtLeastOneMember);
        return;
      }
      handlePreview();
      return;
    }

    if (members.length === 0) {
      setIsMemberFormOpen(true);
      showAlert.warning('ध्यान दें', t.addAtLeastOneMember);
      return;
    }

    if (!signature) {
      showAlert.warning('हस्ताक्षर आवश्यक', t.uploadSignatureAlert);
      return;
    }

    const firstMember = members[0];
    const applicantName =
      form.name.trim() ||
      firstMember?.nameAddressGotra.split(',')[0]?.trim() ||
      'Applicant';

    setLoading(true);

    try {
      showAlert.loading(
        'आवेदन जमा किया जा रहा है...',
        'कृपया प्रतीक्षा करें, विवरण एवं फ़ोटो सुरक्षित रूप से अपलोड किए जा रहे हैं...',
      );

      // 1. Upload signature image to Cloudinary if selected
      let finalSignatureUrl = signature;
      if (signatureFile) {
        try {
          finalSignatureUrl = await uploadApi.uploadImage(signatureFile, 'damamai/signatures');
        } catch (uploadErr) {
          console.warn('Signature upload error, falling back to direct data:', uploadErr);
        }
      }

      // 2. Upload all member photos to Cloudinary all at once
      const finalMembers = await Promise.all(
        members.map(async (member, index) => {
          let photoUrl = member.photo;
          if (member.photoFile) {
            try {
              photoUrl = await uploadApi.uploadImage(member.photoFile, 'damamai/members');
            } catch (uploadErr) {
              console.warn(`Member ${index} photo upload error:`, uploadErr);
            }
          }
          return {
            id: `fm-${index}`,
            nameAddressGotra: member.nameAddressGotra,
            age: member.age,
            gender: member.gender,
            education: member.education,
            occupation: member.occupation,
            income: member.income,
            maritalStatus: member.maritalStatus,
            relationToHead: member.relationToHead,
            mobile: member.mobile,
            details: member.details,
            photo: photoUrl,
          };
        }),
      );

      const primaryMobile =
        form.mobile.trim() ||
        finalMembers.find((m) => m.mobile?.trim())?.mobile?.trim() ||
        '';

      const payload = {
        name: applicantName,
        father: form.father,
        caste: form.caste,
        gotra: form.gotra,
        mobile: primaryMobile,
        village: form.village,
        tehsil: form.tehsil,
        district: form.district,
        familyId: form.familyId,
        fee: form.fee,
        place: form.place,
        date: form.date,
        signature: finalSignatureUrl,
        familyMembers: finalMembers,
      };

      const validationResult = applicationZodSchema.safeParse(payload);
      if (!validationResult.success) {
        const firstIssue = validationResult.error.issues[0];
        showAlert.close();
        showAlert.warning('अमान्य विवरण (Form Incomplete)', firstIssue.message);
        setLoading(false);
        return;
      }

      const submittedUser = await userApi.submitApplicationForm({
        name: applicantName,
        fatherName: form.father || 'Father Name',
        gotra: form.gotra || 'Gotra',
        mobile: primaryMobile,
        district: form.district || 'District',
        familyId: form.familyId || 'FAM-99812',
        place: form.place,
        date: form.date,
        fee: form.fee,
        caste: form.caste,
        village: form.village,
        tehsil: form.tehsil,
        signature: finalSignatureUrl,
        familyMembers: finalMembers,
      });

      setSubmitted(true);
      if (submittedUser) {
        localStorage.setItem('current_applicant_record', JSON.stringify(submittedUser));
      }
      showAlert.close();
      await showAlert.success(
        'आवेदन सफलतापूर्वक जमा हुआ (Application Submitted)!',
        `आपका पंजीयन क्रमांक (Reg ID): ${submittedUser.regId || 'सत्यापित'} सुरक्षित हो गया है। कृपया सदस्यता शुल्क विवरण देखें।`,
      );

      navigate('/payment');
    } catch (error: any) {
      console.error('Application submit failed:', error);
      showAlert.close();
      showAlert.error(
        t.errorOccurred,
        error?.response?.data?.message || error?.message || 'कृपया विवरण जाँचें और पुनः प्रयास करें।',
      );
    } finally {
      setLoading(false);
    }
  };

  const currentMemberNumber =
    editingIndex !== null ? editingIndex + 1 : members.length + 1;

  return (
    <div className="space-y-4">
      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate('/information')}
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs sm:text-sm font-bold text-slate-600 transition hover:bg-white hover:text-primary"
      >
        <ArrowLeft size={16} />
        {t.backToInfo}
      </button>

      <form
        onSubmit={submit}
        className="overflow-hidden rounded-2xl border border-primary/30 bg-white shadow-lg"
      >
        {/* Header */}
        <header className="relative overflow-hidden border-b border-primary/30 bg-gradient-to-b from-primary/5 via-white to-white px-4 py-5 sm:px-8 sm:py-6">
          <div className="absolute inset-x-0 top-0 h-1 bg-primary" />

          <div className="mx-auto max-w-5xl text-center">
            <div className="mx-auto mb-2 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <Users size={22} />
            </div>

            <h1 className="text-xl font-black tracking-tight text-primary sm:text-3xl">
              {t.applicationFormTitle}
            </h1>

            <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-500">
              {t.fillCarefully}
            </p>

            {/* Step Progress */}
            <div className="mx-auto mt-4 flex max-w-md items-center justify-center gap-3">
              <StepIndicator
                active={viewMode === 'form'}
                number="1"
                label={t.memberInfoStep}
              />

              <div className="h-px flex-1 bg-slate-200" />

              <StepIndicator
                active={viewMode === 'review'}
                number="2"
                label={t.previewBtn}
              />
            </div>
          </div>
        </header>

        <div className="space-y-5 p-4 sm:p-6 lg:p-8">
          {/* =========================================================
              FORM MODE
          ========================================================== */}
          {viewMode === 'form' && (
            <>
              {/* Letter / information */}
              <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                <div className="max-w-4xl space-y-0.5 text-xs sm:text-sm leading-6 text-slate-800">
                  <p>{t.letterHeader1}</p>
                  <p>{t.letterHeader2}</p>
                  <p>{t.letterHeader3}</p>
                </div>

                <p className="mt-2 text-xs sm:text-sm font-black text-slate-950">
                  {t.letterSubject}
                </p>

                <p className="mt-2 max-w-5xl text-xs sm:text-sm leading-6 text-slate-700">
                  {t.letterBody}
                </p>
              </section>

              {/* Application Information */}
              <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                <div className="mb-4">
                  <h2 className="text-lg font-black text-slate-900">
                    {t.applicationInfo}
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {t.applicationInfoSub}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Field
                    label={t.feeLabel}
                    value={form.fee}
                    onChange={(value) => updateForm('fee', value)}
                    placeholder="500"
                  />

                  <Field
                    label={t.familyIdLabel}
                    value={form.familyId}
                    onChange={(value) => updateForm('familyId', value)}
                    placeholder="FAM-XXXXX"
                  />

                  <Field
                    label={t.applicantNameLabel}
                    required
                    value={form.name}
                    onChange={(value) => updateForm('name', value)}
                    placeholder={t.applicantNamePlaceholder}
                  />

                  <Field
                    label={t.fatherNameLabel}
                    value={form.father}
                    onChange={(value) => updateForm('father', value)}
                    placeholder={t.fatherNamePlaceholder}
                  />

                  <Field
                    label={t.gotraLabel}
                    value={form.gotra}
                    onChange={(value) => updateForm('gotra', value)}
                    placeholder={t.gotraPlaceholder}
                  />

                  <Field
                    label={t.mobile}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={form.mobile}
                    onChange={(value) => updateForm('mobile', value)}
                    placeholder={t.mobilePlaceholder}
                  />

                  <LocationSelectGroup
                    district={form.district}
                    tehsil={form.tehsil}
                    village={form.village}
                    onDistrictChange={(value) => updateForm('district', value)}
                    onTehsilChange={(value) => updateForm('tehsil', value)}
                    onVillageChange={(value) => updateForm('village', value)}
                  />
                </div>
              </section>

              {/* =========================================================
                  SAVED FAMILY MEMBERS TABLE (Renders above input form)
              ========================================================== */}
              {members.length > 0 && (
                <section className="overflow-hidden rounded-xl border border-primary/30 bg-white shadow-sm">
                  <div className="flex flex-col gap-2 border-b border-primary/20 bg-primary/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-white">
                        <Users size={16} />
                      </div>
                      <div>
                        <h2 className="text-base font-black text-primary">
                          {t.savedFamilyMembersTitle}
                        </h2>
                        <p className="text-xs text-text-muted">
                          {t.membersSavedNotice.replace(
                            '{count}',
                            String(members.length),
                          )}
                        </p>
                      </div>
                    </div>

                    <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-black text-primary border border-primary/20 shadow-2xs">
                      {members.length} सदस्य सुरक्षित
                    </span>
                  </div>

                  <div className="p-3 sm:p-4 overflow-x-auto">
                    <table className="w-full min-w-[700px] border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-bold">
                          <th className="border border-slate-200 px-2.5 py-2 text-center w-12">
                            #
                          </th>
                          <th className="border border-slate-200 px-3 py-2 text-left">
                            {t.nameAddressGotraLabel}
                          </th>
                          <th className="border border-slate-200 px-2.5 py-2 text-center w-16">
                            {t.age}
                          </th>
                          <th className="border border-slate-200 px-2.5 py-2 text-center w-24">
                            {t.gender}
                          </th>
                          <th className="border border-slate-200 px-3 py-2 text-left">
                            {t.relationToHead}
                          </th>
                          <th className="border border-slate-200 px-3 py-2 text-left">
                            {t.mobile}
                          </th>
                          <th className="border border-slate-200 px-3 py-2 text-left">
                            {t.occupation}
                          </th>
                          <th className="border border-slate-200 px-3 py-2 text-center w-36">
                            {t.actions}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((member, index) => (
                          <tr
                            key={`saved-member-${index}-${member.mobile}`}
                            className={`transition hover:bg-primary/5 ${
                              editingIndex === index
                                ? 'bg-primary/10 font-semibold'
                                : 'odd:bg-white even:bg-slate-50/70'
                            }`}
                          >
                            <td className="border border-slate-200 px-2.5 py-2 text-center font-black text-slate-700">
                              {index + 1}
                            </td>
                            <td className="border border-slate-200 px-3 py-2">
                              <div className="font-bold text-slate-900">
                                {member.nameAddressGotra || '-'}
                              </div>
                              {member.details && (
                                <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
                                  {member.details}
                                </div>
                              )}
                            </td>
                            <td className="border border-slate-200 px-2.5 py-2 text-center">
                              {member.age || '-'}
                            </td>
                            <td className="border border-slate-200 px-2.5 py-2 text-center">
                              {member.gender || '-'}
                            </td>
                            <td className="border border-slate-200 px-3 py-2">
                              {member.relationToHead || '-'}
                            </td>
                            <td className="border border-slate-200 px-3 py-2">
                              {member.mobile || '-'}
                            </td>
                            <td className="border border-slate-200 px-3 py-2">
                              {member.occupation || '-'}
                            </td>
                            <td className="border border-slate-200 px-3 py-2 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleEditMember(index)}
                                  className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary transition hover:bg-primary/20"
                                >
                                  <Edit3 size={13} />
                                  {t.edit}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMember(index)}
                                  className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600 transition hover:bg-red-100"
                                >
                                  <Trash2 size={13} />
                                  {t.delete}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* =========================================================
                  CURRENT FAMILY MEMBER FORM OR ADD MEMBER BUTTON
              ========================================================== */}
              {!isMemberFormOpen ? (
                <div className="rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 p-6 text-center transition hover:border-primary/50">
                  <div className="mx-auto flex max-w-md flex-col items-center gap-3">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                      <UserPlus size={24} />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-800 sm:text-lg">
                        {members.length === 0
                          ? 'परिवार का कोई सदस्य नहीं जुड़ा है'
                          : `कुल ${members.length} सदस्य जोड़े गए हैं`}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        नया सदस्य जोड़ने के लिए नीचे दिए गए बटन पर क्लिक करें। आप अपनी आवश्यकतानुसार कितने भी सदस्य जोड़ सकते हैं।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddNewMemberClick}
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-primary-hover active:scale-95"
                    >
                      <Plus size={18} />
                      {t.addNewMemberBtn}
                    </button>
                  </div>
                </div>
              ) : (
                <section
                  id="family-member-form-section"
                  className="overflow-hidden rounded-xl border border-primary/30 bg-white shadow-sm"
                >
                  <div className="flex flex-col gap-3 border-b border-primary/20 bg-primary/5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary font-black text-white text-sm">
                        {currentMemberNumber}
                      </div>

                      <div>
                        <h2 className="text-base font-black text-primary sm:text-lg">
                          {editingIndex !== null
                            ? t.editFamilyMemberHeader.replace(
                                '{num}',
                                String(currentMemberNumber),
                              )
                            : t.addFamilyMemberHeader}
                        </h2>

                        <p className="text-xs text-slate-500">
                          {t.fillCarefullySub}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-black text-primary shadow-2xs border border-primary/20">
                        {editingIndex !== null ? 'संपादन मोड' : `सदस्य संख्या: ${currentMemberNumber}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          resetMemberForm();
                          setIsMemberFormOpen(false);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                        title="बंद करें"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4 p-4 sm:p-6">
                    {/* Member input fields */}
                    <div className="grid gap-3.5 md:grid-cols-2">
                      <MemberField
                        label={t.nameAddressGotraLabel}
                        value={currentMember.nameAddressGotra}
                        onChange={(value) =>
                          updateCurrentMember('nameAddressGotra', sanitizeText(value, 100))
                        }
                        onBlur={() => handleBlurMemberField('nameAddressGotra')}
                        placeholder={t.nameAddressGotraPlaceholder}
                        required
                        error={memberTouched.nameAddressGotra ? memberErrors.nameAddressGotra : undefined}
                        className="md:col-span-2"
                      />

                      <MemberField
                        label={t.age}
                        value={currentMember.age}
                        onChange={(value) => updateCurrentMember('age', sanitizeAge(value))}
                        onBlur={() => handleBlurMemberField('age')}
                        placeholder={t.agePlaceholder}
                        inputMode="numeric"
                        maxLength={3}
                        required
                        error={memberTouched.age ? memberErrors.age : undefined}
                      />

                      <MemberSelect
                        label={t.gender}
                        value={currentMember.gender}
                        onChange={(value) =>
                          updateCurrentMember('gender', value)
                        }
                        onBlur={() => handleBlurMemberField('gender')}
                        options={getGenderOptions(language)}
                        required
                        error={memberTouched.gender ? memberErrors.gender : undefined}
                      />

                      <MemberField
                        label={t.education}
                        value={currentMember.education}
                        onChange={(value) =>
                          updateCurrentMember('education', value)
                        }
                        onBlur={() => handleBlurMemberField('education')}
                        placeholder={t.educationPlaceholder}
                        error={memberTouched.education ? memberErrors.education : undefined}
                      />

                      <MemberField
                        label={t.occupation}
                        value={currentMember.occupation}
                        onChange={(value) =>
                          updateCurrentMember('occupation', value)
                        }
                        onBlur={() => handleBlurMemberField('occupation')}
                        placeholder={t.occupationPlaceholder}
                        error={memberTouched.occupation ? memberErrors.occupation : undefined}
                      />

                      <MemberField
                        label={t.income}
                        value={currentMember.income}
                        onChange={(value) =>
                          updateCurrentMember('income', sanitizeDigits(value, 10))
                        }
                        onBlur={() => handleBlurMemberField('income')}
                        placeholder={t.incomePlaceholder}
                        inputMode="numeric"
                        error={memberTouched.income ? memberErrors.income : undefined}
                      />

                      <MemberSelect
                        label={t.maritalStatus}
                        value={currentMember.maritalStatus}
                        onChange={(value) =>
                          updateCurrentMember('maritalStatus', value)
                        }
                        onBlur={() => handleBlurMemberField('maritalStatus')}
                        options={getMaritalStatusOptions(language)}
                        error={memberTouched.maritalStatus ? memberErrors.maritalStatus : undefined}
                      />

                      <MemberField
                        label={t.mobile}
                        value={currentMember.mobile}
                        onChange={(value) =>
                          updateCurrentMember(
                            'mobile',
                            sanitizeMobile(value),
                          )
                        }
                        onBlur={() => handleBlurMemberField('mobile')}
                        placeholder={t.mobilePlaceholder}
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        error={memberTouched.mobile ? memberErrors.mobile : undefined}
                      />

                      {!isCustomRelation ? (
                        <MemberSelect
                          label={t.relationToHead}
                          value={currentMember.relationToHead}
                          onChange={(value) => {
                            if (value === '__other__') {
                              setIsCustomRelation(true);
                              updateCurrentMember('relationToHead', '');
                            } else {
                              updateCurrentMember('relationToHead', value);
                            }
                          }}
                          onBlur={() => handleBlurMemberField('relationToHead')}
                          options={[
                            ...getRelationToHeadOptions(language),
                            { label: t.otherTypeHere, value: '__other__' },
                          ]}
                          error={memberTouched.relationToHead ? memberErrors.relationToHead : undefined}
                        />
                      ) : (
                        <div className="block">
                          <label className="block">
                            <span className="mb-1 block text-xs font-bold text-slate-700 sm:text-sm">
                              {t.relationToHead}
                            </span>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={currentMember.relationToHead}
                                onChange={(e) =>
                                  updateCurrentMember('relationToHead', sanitizeText(e.target.value, 100))
                                }
                                onBlur={() => handleBlurMemberField('relationToHead')}
                                placeholder={t.enterRelationToHead}
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-primary focus:ring-2 focus:ring-primary/20"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setIsCustomRelation(false);
                                  updateCurrentMember('relationToHead', '');
                                }}
                                className="shrink-0 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200"
                                title={t.fromList}
                              >
                                {t.fromList}
                              </button>
                            </div>
                          </label>
                        </div>
                      )}

                      <div className="md:col-span-2">
                        <label className="block">
                          <span className="mb-1 block text-xs font-bold text-slate-700 sm:text-sm">
                            {t.details}
                          </span>

                          <textarea
                            value={currentMember.details}
                            onChange={(e) =>
                              updateCurrentMember('details', e.target.value)
                            }
                            placeholder={t.detailsPlaceholder}
                            rows={2}
                            className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Member photo upload */}
                    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/80 p-3 sm:p-4">
                      <div className="mb-2">
                        <h3 className="text-xs sm:text-sm font-black text-slate-800">
                          {t.memberPhotoLabel}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {t.photoFormatHint}
                        </p>
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        {currentMember.photo && (
                          <div className="relative h-24 w-20 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
                            <img
                              src={currentMember.photo}
                              alt="Member preview"
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={removeMemberPhoto}
                              className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-white text-slate-700 shadow-md transition hover:bg-red-50 hover:text-red-600"
                              aria-label="Remove photo"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        )}

                        <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-2xs transition hover:bg-primary-hover">
                          {currentMember.photo ? (
                            <ImagePlus size={15} />
                          ) : (
                            <Upload size={15} />
                          )}
                          <span>
                            {currentMember.photo
                              ? t.changePhotoBtn
                              : t.uploadPhotoBtn}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              onMemberPhoto(e.target.files?.[0])
                            }
                          />
                        </label>
                      </div>
                    </div>

                    {/* =========================================================
                        FORM ACTIONS: [ Add New Family Member ] ... [ Save Family Member ]
                    ========================================================== */}
                    <div className="flex flex-col gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          resetMemberForm();
                          setIsMemberFormOpen(false);
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 shadow-2xs transition hover:bg-slate-200"
                      >
                        <X size={16} />
                        {t.cancel}
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleSaveCurrentMember}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md transition hover:bg-primary-hover"
                        >
                          {editingIndex !== null ? (
                            <>
                              <CheckCircle2 size={16} />
                              {t.updateMemberBtn}
                            </>
                          ) : (
                            <>
                              <Save size={16} />
                              {t.saveFamilyMemberBtn}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Signature, Place & Date Section */}
              <SignatureSection
                signature={signature}
                onUpload={onSignatureUpload}
                onRemove={removeSignature}
                place={form.place}
                date={form.date}
                onPlaceChange={(value) => updateForm('place', value)}
                onDateChange={(value) => updateForm('date', value)}
                t={t}
              />

              {/* =========================================================
                  BOTTOM PAGE ACTION: [ PREVIEW ]
              ========================================================== */}
              <div className="border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handlePreview}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm sm:text-base font-black text-white shadow-lg transition hover:bg-slate-800"
                >
                  <Eye size={18} />
                  {t.previewBtn}
                </button>
              </div>
            </>
          )}

          {/* =========================================================
              PREVIEW MODE (Step 2) - Official Paper Application View
          ========================================================== */}
          {viewMode === 'review' && (
            <>
              <div className="overflow-hidden rounded-xl border-[3px] border-[#0b4f8c] bg-white shadow-md">
                <div className="p-4 sm:p-8 space-y-5 text-slate-900">
                  {/* Top Centered Underlined Heading */}
                  <h2 className="text-center text-lg sm:text-2xl font-black tracking-tight text-slate-950 underline underline-offset-4 decoration-2">
                    मध्य प्रदेश दमामी समाज सदस्यता हेतु आवेदन
                  </h2>

                  {/* Formal Application Letter */}
                  <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-slate-900">
                    <p>श्रीमान अध्यक्ष महोदय,</p>
                    <p className="font-bold">मध्य प्रदेश दमामी समाज म. प्र.</p>
                    <p>महोदय,</p>
                    <p className="font-black pt-1">
                      विषय :- समाज की सदस्यता प्रदान करने बाबद ।
                    </p>
                    <p className="pt-1">
                      उपरोक्त विषय में निवेदन है कि मेरे द्वारा समाज की निर्धारित शर्तों, नियमों एवं विधान को सुनकर, पढ़कर समझ लिया है एवं मैं समाज के समस्त नियमों का पालन करने हेतु प्रतिबद्ध हूँ ।
                    </p>
                    <p>अतः मुझे समाज की सदस्यता प्रदान करने का कष्ट करें ।</p>
                    <p className="pt-1">
                      निर्धारित सदस्यता शुल्क रु.{' '}
                      <span className="inline-block min-w-[70px] border-b border-dotted border-slate-700 px-2 text-center font-bold text-[#0b4f8c]">
                        {form.fee || '500'}
                      </span>{' '}
                      आवेदन के साथ संलग्न है ।
                    </p>
                    <p className="font-bold pt-1">
                      मेरी व्यक्तिगत एवं पारिवारिक जानकारी निम्नानुसार है :-
                    </p>
                    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 pt-0.5">
                      <p className="font-bold">
                        परिवार आई डी क्रमांक{' '}
                        <span className="inline-block min-w-[130px] border-b border-dotted border-slate-700 px-2 font-bold text-[#0b4f8c]">
                          {form.familyId || '—'}
                        </span>
                      </p>
                      {form.name && (
                        <p className="text-xs sm:text-sm">
                          <span className="font-bold">आवेदक का नाम:</span>{' '}
                          <span className="border-b border-dotted border-slate-600 px-1 font-semibold">
                            {form.name}
                          </span>
                        </p>
                      )}
                      {form.father && (
                        <p className="text-xs sm:text-sm">
                          <span className="font-bold">पिता का नाम:</span>{' '}
                          <span className="border-b border-dotted border-slate-600 px-1 font-semibold">
                            {form.father}
                          </span>
                        </p>
                      )}
                      {form.gotra && (
                        <p className="text-xs sm:text-sm">
                          <span className="font-bold">गोत्र:</span>{' '}
                          <span className="border-b border-dotted border-slate-600 px-1 font-semibold">
                            {form.gotra}
                          </span>
                        </p>
                      )}
                      {(form.village || form.tehsil || form.district) && (
                        <p className="text-xs sm:text-sm">
                          <span className="font-bold">पता:</span>{' '}
                          <span className="border-b border-dotted border-slate-600 px-1 font-semibold">
                            {[form.village, form.tehsil, form.district].filter(Boolean).join(', ')}
                          </span>
                        </p>
                      )}
                      {form.mobile && (
                        <p className="text-xs sm:text-sm">
                          <span className="font-bold">मोबाइल:</span>{' '}
                          <span className="border-b border-dotted border-slate-600 px-1 font-semibold">
                            {form.mobile}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Official 9-Row Blue-Header Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] border-collapse border border-[#1e5c82] text-xs">
                      <thead>
                        <tr className="bg-[#76b5d8] text-slate-950 font-bold text-center">
                          <th className="border border-[#1e5c82] px-2 py-2 w-10">क्र.</th>
                          <th className="border border-[#1e5c82] px-2.5 py-2 text-left min-w-[180px]">
                            परिवार के सदस्यों का नाम व पता एवं गोत्र
                          </th>
                          <th className="border border-[#1e5c82] px-2 py-2 w-14">उम्र</th>
                          <th className="border border-[#1e5c82] px-2 py-2 w-16">लिंग</th>
                          <th className="border border-[#1e5c82] px-2 py-2 w-24">मुखिया से संबंध</th>
                          <th className="border border-[#1e5c82] px-2 py-2">शैक्षणिक योग्यता</th>
                          <th className="border border-[#1e5c82] px-2 py-2">वर्तमान में कार्यरत स्थिति</th>
                          <th className="border border-[#1e5c82] px-2 py-2 w-20">वार्षिक आय</th>
                          <th className="border border-[#1e5c82] px-2 py-2 w-24">वैवाहिक स्थिति</th>
                          <th className="border border-[#1e5c82] px-2 py-2">विवरण</th>
                          <th className="border border-[#1e5c82] px-2 py-2 w-20">कार्रवाई</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from({ length: Math.max(members.length, 9) }).map((_, index) => {
                          const member = members[index];
                          return (
                            <tr key={`paper-row-${index}`} className="bg-white hover:bg-sky-50/40">
                              <td className="border border-[#1e5c82] px-2 py-2 text-center font-bold">
                                {index + 1}.
                              </td>
                              <td className="border border-[#1e5c82] px-2.5 py-2">
                                {member ? (
                                  <div>
                                    <p className="font-bold text-slate-900">
                                      {member.nameAddressGotra || '—'}
                                    </p>
                                    {member.mobile && (
                                      <p className="text-[11px] text-slate-600">
                                        मो.: {member.mobile}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-300">&nbsp;</span>
                                )}
                              </td>
                              <td className="border border-[#1e5c82] px-2 py-2 text-center">
                                {member ? (member.age || '—') : <span className="text-slate-300">......</span>}
                              </td>
                              <td className="border border-[#1e5c82] px-2 py-2 text-center">
                                {member ? (member.gender || '—') : <span className="text-slate-300">......</span>}
                              </td>
                              <td className="border border-[#1e5c82] px-2 py-2 text-center">
                                {member ? (member.relationToHead || '—') : <span className="text-slate-300">......</span>}
                              </td>
                              <td className="border border-[#1e5c82] px-2 py-2 text-center">
                                {member ? (member.education || '—') : <span className="text-slate-300">..........</span>}
                              </td>
                              <td className="border border-[#1e5c82] px-2 py-2 text-center">
                                {member ? (member.occupation || '—') : <span className="text-slate-300">..........</span>}
                              </td>
                              <td className="border border-[#1e5c82] px-2 py-2 text-center">
                                {member ? (member.income || '—') : <span className="text-slate-300">......</span>}
                              </td>
                              <td className="border border-[#1e5c82] px-2 py-2 text-center">
                                {member ? (member.maritalStatus || '—') : <span className="text-slate-300">......</span>}
                              </td>
                              <td className="border border-[#1e5c82] px-2 py-2 text-center">
                                {member ? (member.details || '—') : <span className="text-slate-300">..........</span>}
                              </td>
                              <td className="border border-[#1e5c82] px-2 py-1.5 text-center">
                                {member ? (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEditMember(index)}
                                      className="rounded bg-primary/10 p-1 text-primary transition hover:bg-primary/20"
                                      title={t.edit}
                                    >
                                      <Edit3 size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteMember(index)}
                                      className="rounded bg-red-50 p-1 text-red-600 transition hover:bg-red-100"
                                      title={t.delete}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Signature, Place & Date Footer Row */}
                  <div className="flex flex-col gap-4 pt-3 sm:flex-row sm:items-end sm:justify-between text-xs sm:text-sm font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <span>हस्ताक्षर सदस्य:</span>
                      {signature ? (
                        <img
                          src={signature}
                          alt={t.applicantSignature}
                          className="h-9 max-w-[140px] border-b border-dotted border-slate-700 object-contain pb-0.5"
                        />
                      ) : (
                        <span className="inline-block min-w-[110px] border-b border-dotted border-slate-700 text-center text-slate-400">
                          —
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span>स्थान:</span>
                      <span className="inline-block min-w-[100px] border-b border-dotted border-slate-700 px-2 text-center font-bold text-[#0b4f8c]">
                        {form.place || '—'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span>दिनांक:</span>
                      <span className="inline-block min-w-[110px] border-b border-dotted border-slate-700 px-2 text-center font-bold text-[#0b4f8c]">
                        {form.date || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Blue Strip */}
                <div className="bg-[#76b5d8] px-4 py-1.5 text-right text-xs font-bold text-slate-900">
                  मध्य प्रदेश दमामी समाज
                </div>
              </div>

              {/* Signature Upload Prompt if missing */}
              {!signature && (
                <SignatureSection
                  signature={signature}
                  onUpload={onSignatureUpload}
                  onRemove={removeSignature}
                  place={form.place}
                  date={form.date}
                  onPlaceChange={(value) => updateForm('place', value)}
                  onDateChange={(value) => updateForm('date', value)}
                  t={t}
                />
              )}

              {/* Final Actions on Preview Mode */}
              <div className="flex flex-col gap-2.5 border-t border-slate-200 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setViewMode('form')}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs sm:text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  {t.backToFormBtn}
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm sm:text-base font-black text-white shadow-lg shadow-primary/20 transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? t.submitting : t.finalSubmitBtn}
                  <CheckCircle2 size={18} />
                </button>
              </div>
            </>
          )}
        </div>
      </form>

      {/* Declaration Confirmation Modal before Final Review */}
      {showDeclarationModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-primary/20 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <CheckCircle2 size={22} />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  {t.declarationModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDeclarationModal(false)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs sm:text-sm leading-relaxed text-slate-700">
              {t.declarationModalDesc}
            </div>

            <label
              className={`mt-4 flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                declarationChecked
                  ? 'border-primary bg-primary/5'
                  : 'border-slate-200 bg-slate-50 hover:border-primary/40'
              }`}
            >
              <input
                type="checkbox"
                checked={declarationChecked}
                onChange={(e) => setDeclarationChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-primary accent-primary focus:ring-primary"
              />
              <span className="text-xs sm:text-sm font-bold leading-snug text-slate-800 select-none">
                {t.declarationCheckboxText}
              </span>
            </label>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeclarationModal(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={!declarationChecked}
                onClick={handleConfirmDeclarationAndNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-black text-white shadow-md transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{t.declarationNextBtn}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {submitted && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={30} />
            </div>

            <h3 className="mt-4 text-xl font-black text-slate-900">
              {t.applicationSuccess}
            </h3>

            <p className="mt-1 text-xs sm:text-sm leading-5 text-slate-500">
              {t.redirectingPayment}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   STEP INDICATOR
============================================================ */

function StepIndicator({
  active,
  number,
  label,
}: {
  active: boolean;
  number: string;
  label: string;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <div
        className={`grid h-7 w-7 place-items-center rounded-full text-xs font-black ${
          active
            ? 'bg-primary text-white'
            : 'bg-slate-100 text-slate-400'
        }`}
      >
        {number}
      </div>

      <span
        className={`hidden text-xs font-black sm:block ${
          active ? 'text-primary' : 'text-slate-400'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

/* ============================================================
   MEMBER FIELD (COMPACT)
============================================================ */

function MemberField({
  label,
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  type = 'text',
  inputMode,
  maxLength,
  error,
  className = '',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
  inputMode?: 'text' | 'numeric' | 'tel' | 'email' | 'url' | 'decimal';
  maxLength?: number;
  error?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-bold text-slate-700 sm:text-sm">
        {label}
        {required && <b className="ml-0.5 text-red-500">*</b>}
      </span>

      <input
        required={required}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        inputMode={inputMode}
        maxLength={maxLength}
        placeholder={placeholder ?? label}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-xs sm:text-sm outline-none transition placeholder:text-slate-300 ${
          error
            ? 'border-red-500 bg-red-50/20 text-red-950 focus:border-red-600 focus:ring-2 focus:ring-red-200'
            : 'border-slate-200 text-slate-800 focus:border-primary focus:ring-2 focus:ring-primary/20'
        }`}
      />

      {error && (
        <p className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1.5">
          <AlertCircle size={14} className="shrink-0 text-red-500" />
          <span>{error}</span>
        </p>
      )}
    </label>
  );
}

function MemberSelect({
  label,
  value,
  onChange,
  onBlur,
  options,
  required = false,
  error,
  className = '',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  options: { label: string; value: string }[];
  required?: boolean;
  error?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-bold text-slate-700 sm:text-sm">
        {label}
        {required && <b className="ml-0.5 text-red-500">*</b>}
      </span>

      <select
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-xs sm:text-sm outline-none transition ${
          error
            ? 'border-red-500 bg-red-50/20 text-red-950 focus:border-red-600 focus:ring-2 focus:ring-red-200'
            : 'border-slate-200 text-slate-800 focus:border-primary focus:ring-2 focus:ring-primary/20'
        }`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {error && (
        <p className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1.5">
          <AlertCircle size={14} className="shrink-0 text-red-500" />
          <span>{error}</span>
        </p>
      )}
    </label>
  );
}

/* ============================================================
   NORMAL FIELD (COMPACT)
============================================================ */

function Field({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  type = 'text',
  inputMode,
  maxLength,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  maxLength?: number;
  error?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-slate-700 sm:text-sm">
        {label}
        {required && <b className="ml-0.5 text-red-500">*</b>}
      </span>

      <input
        required={required}
        type={type}
        inputMode={inputMode}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? label}
        className={`w-full rounded-lg border bg-white px-3 py-1.5 text-xs sm:text-sm outline-none transition placeholder:text-slate-300 ${
          error
            ? 'border-red-500 bg-red-50/20 text-red-950 focus:border-red-600 focus:ring-2 focus:ring-red-200'
            : 'border-slate-200 text-slate-800 focus:border-primary focus:ring-2 focus:ring-primary/20'
        }`}
      />

      {error && (
        <p className="mt-1 text-xs font-semibold text-red-600 flex items-center gap-1.5">
          <AlertCircle size={14} className="shrink-0 text-red-500" />
          <span>{error}</span>
        </p>
      )}
    </label>
  );
}

/* ============================================================
   SIGNATURE SECTION (COMPACT)
============================================================ */

function SignatureSection({
  signature,
  onUpload,
  onRemove,
  place,
  date,
  onPlaceChange,
  onDateChange,
  t,
}: {
  signature: string | null;
  onUpload: (file?: File) => void;
  onRemove: () => void;
  place: string;
  date: string;
  onPlaceChange: (value: string) => void;
  onDateChange: (value: string) => void;
  t: ReturnType<typeof useLanguage>['t'];
}) {
  return (
    <section className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 sm:p-4 md:grid-cols-3">
      {/* Signature Field */}
      <div className="md:col-span-1">
        <span className="mb-1 block text-xs font-bold text-slate-700 sm:text-sm">
          {t.applicantSignature}
          <b className="ml-0.5 text-red-500">*</b>
        </span>

        {!signature ? (
          <div className="flex flex-col gap-1">
            <div className="flex h-[38px] items-center rounded-lg border border-slate-200 bg-white px-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-primary transition hover:text-primary-hover">
                <Upload size={14} />
                <span>{t.uploadSignatureBtn}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    onUpload(e.target.files?.[0])
                  }
                />
              </label>
            </div>
            <p className="text-[10px] font-semibold text-slate-400">
              {t.photoFormatHint}
            </p>
          </div>
        ) : (
          <div className="flex h-[38px] items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1">
            <div className="relative h-7 w-20 overflow-hidden rounded border border-slate-200 bg-slate-50">
              <img
                src={signature}
                alt={t.applicantSignature}
                className="h-full w-full object-contain"
              />
              <button
                type="button"
                onClick={onRemove}
                className="absolute right-0.5 top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-white text-slate-700 shadow-2xs transition hover:bg-red-50 hover:text-red-600"
                aria-label="Remove signature"
              >
                <X size={9} />
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1 rounded bg-primary px-2 py-1 text-[11px] font-bold text-white transition hover:bg-primary-hover">
              <ImagePlus size={12} />
              <span>{t.changeSignatureBtn}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  onUpload(e.target.files?.[0])
                }
              />
            </label>
          </div>
        )}
      </div>

      {/* Place */}
      <Field
        label={t.place}
        value={place}
        onChange={onPlaceChange}
        placeholder={t.place}
      />

      {/* Date */}
      <Field
        label={t.date}
        type="date"
        value={date}
        onChange={onDateChange}
      />
    </section>
  );
}

