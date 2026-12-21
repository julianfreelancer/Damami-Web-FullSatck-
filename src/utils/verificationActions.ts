import Swal from 'sweetalert2';
import { adminApi } from '../api/admin.api';
import { superAdminApi } from '../api/superAdmin.api';
import type { UserRecord } from '../types/user.types';
import { showAlert } from './alert';

export type VerifyActorRole = 'TEHSIL_ADMIN' | 'DISTRICT_ADMIN' | 'SUPERADMIN';

export const canActorVerifyUser = (
  actorRole: string,
  user: Pick<UserRecord, 'verificationStage'>,
): boolean => {
  const stage = user.verificationStage || 'TEHSIL_PENDING';
  const roleUpper = actorRole.toUpperCase();
  if (roleUpper === 'TEHSIL_ADMIN') return stage === 'TEHSIL_PENDING';
  if (roleUpper === 'DISTRICT_ADMIN') return stage === 'DISTRICT_PENDING';
  if (roleUpper === 'SUPERADMIN') return stage !== 'VERIFIED' && stage !== 'REJECTED';
  return false;
};

export const canActorRejectUser = (
  actorRole: string,
  user: Pick<UserRecord, 'verificationStage'>,
): boolean => {
  const stage = user.verificationStage || 'TEHSIL_PENDING';
  const roleUpper = actorRole.toUpperCase();
  if (roleUpper === 'TEHSIL_ADMIN') return stage === 'TEHSIL_PENDING';
  if (roleUpper === 'DISTRICT_ADMIN') return stage === 'DISTRICT_PENDING';
  if (roleUpper === 'SUPERADMIN') return stage !== 'VERIFIED' && stage !== 'REJECTED';
  return false;
};

export const promptAndExecuteVerification = async ({
  user,
  action,
  actorRole,
  isHi,
  onSuccess,
}: {
  user: UserRecord;
  action: 'VERIFY' | 'REJECT' | 'REOPEN';
  actorRole: string;
  isHi: boolean;
  onSuccess?: (updated: UserRecord) => void;
}): Promise<void> => {
  const isReject = action === 'REJECT';
  const isReopen = action === 'REOPEN';

  const result = await Swal.fire({
    title: isReject
      ? isHi
        ? 'आवेदन अस्वीकार करें'
        : 'Reject Application'
      : isReopen
        ? isHi
          ? 'आवेदन पुनः सत्यापन हेतु खोलें'
          : 'Reopen Application'
        : isHi
          ? 'आवेदन सत्यापित करें'
          : 'Verify Application',
    html: `<p style="font-size:13px;color:#475569;margin-bottom:8px;"><strong>${user.name}</strong> (${user.regId || ''})</p>`,
    input: 'textarea',
    inputLabel: isReject
      ? isHi
        ? 'अस्वीकृति का कारण लिखें (अनिवार्य)'
        : 'Reason for rejection (required)'
      : isHi
        ? 'टिप्पणी / रिमार्क (वैकल्पिक)'
        : 'Verification remarks (optional)',
    inputPlaceholder: isReject
      ? isHi
        ? 'अस्वीकार करने का स्पष्ट कारण लिखें...'
        : 'Enter reason for rejection...'
      : isHi
        ? 'सत्यापन टिप्पणी लिखें...'
        : 'Enter remarks...',
    showCancelButton: true,
    confirmButtonText: isReject
      ? isHi
        ? 'हाँ, अस्वीकार करें'
        : 'Confirm Reject'
      : isReopen
        ? isHi
          ? 'पुनः खोलें'
          : 'Reopen'
        : isHi
          ? 'हाँ, सत्यापित करें'
          : 'Confirm Verify',
    cancelButtonText: isHi ? 'रद्द करें' : 'Cancel',
    confirmButtonColor: isReject ? '#dc2626' : '#0f4c5c',
    preConfirm: (val) => {
      if (isReject && !String(val || '').trim()) {
        Swal.showValidationMessage(
          isHi ? 'कृपया अस्वीकृति का कारण लिखें।' : 'Please enter a rejection reason.',
        );
        return false;
      }
      return String(val || '').trim();
    },
  });

  if (!result.isConfirmed) return;

  const remarks = typeof result.value === 'string' ? result.value : '';

  try {
    showAlert.loading(
      isHi ? 'सहेजा जा रहा है...' : 'Processing...',
      isHi ? 'कृपया प्रतीक्षा करें' : 'Please wait',
    );

    const roleUpper = actorRole.toUpperCase();
    const updated =
      roleUpper === 'SUPERADMIN'
        ? await superAdminApi.verifyMember(user.id, action, remarks)
        : await adminApi.verifyMember(user.id, action === 'REOPEN' ? 'VERIFY' : action, remarks);

    showAlert.close();
    await showAlert.success(
      isHi ? 'सफलतापूर्वक अपडेट हुआ' : 'Updated Successfully',
      isReject
        ? isHi
          ? `सदस्य "${user.name}" का आवेदन अस्वीकार कर दिया गया।`
          : `Application for "${user.name}" has been rejected.`
        : isReopen
          ? isHi
            ? `सदस्य "${user.name}" का आवेदन पुनः तहसील सत्यापन हेतु खोला गया।`
            : `Application for "${user.name}" reopened for Tehsil verification.`
          : isHi
            ? `सदस्य "${user.name}" का सत्यापन सफलतापूर्वक पूर्ण हुआ।`
            : `Application for "${user.name}" verified successfully.`,
    );

    if (onSuccess) onSuccess(updated);
  } catch (err: any) {
    showAlert.close();
    await showAlert.error(
      isHi ? 'त्रुटि' : 'Error',
      err?.response?.data?.message || err?.message || 'Verification action failed.',
    );
  }
};
