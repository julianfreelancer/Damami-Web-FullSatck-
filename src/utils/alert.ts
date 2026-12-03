import Swal from 'sweetalert2';

const baseClass = {
  popup: 'rounded-3xl shadow-2xl',
  confirmButton: 'rounded-xl px-5 py-2.5 font-bold',
};

export const showAlert = {
  success: (title: string, text?: string) => {
    return Swal.fire({
      icon: 'success',
      title,
      text,
      timer: 2000,
      timerProgressBar: true,
      showConfirmButton: false,
      confirmButtonColor: '#0f766e',
      customClass: baseClass,
    });
  },

  error: (title: string, text?: string) => {
    return Swal.fire({
      icon: 'error',
      title,
      text,
      timer: 2000,
      timerProgressBar: true,
      showConfirmButton: false,
      confirmButtonColor: '#be123c',
      customClass: baseClass,
    });
  },

  warning: (title: string, text?: string) => {
    return Swal.fire({
      icon: 'warning',
      title,
      text,
      timer: 2000,
      timerProgressBar: true,
      showConfirmButton: false,
      confirmButtonColor: '#d97706',
      customClass: baseClass,
    });
  },

  confirm: async (
    title: string,
    text: string,
    confirmButtonText?: string,
    cancelButtonText?: string,
  ): Promise<boolean> => {
    const lang = localStorage.getItem('app_language') || 'hi';

    const defaultConfirm =
      lang === 'hi' ? 'हाँ, जारी रखें' : 'Yes, Proceed';

    const defaultCancel =
      lang === 'hi' ? 'रद्द करें' : 'Cancel';

    const result = await Swal.fire({
      title,
      text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#0f766e',
      cancelButtonColor: '#64748b',
      confirmButtonText: confirmButtonText || defaultConfirm,
      cancelButtonText: cancelButtonText || defaultCancel,
      reverseButtons: true,
      customClass: {
        popup: 'rounded-3xl shadow-2xl',
        confirmButton: 'rounded-xl px-5 py-2.5 font-bold',
        cancelButton: 'rounded-xl px-5 py-2.5 font-bold',
      },
    });

    return result.isConfirmed;
  },

  loading: (title?: string, text?: string) => {
    const lang = localStorage.getItem('app_language') || 'hi';

    const defaultTitle =
      lang === 'hi' ? 'कृपया प्रतीक्षा करें...' : 'Please wait...';

    const defaultText =
      lang === 'hi' ? 'प्रक्रिया चल रही है...' : 'Processing...';

    Swal.fire({
      title: title || defaultTitle,
      text: text || defaultText,
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => {
        Swal.showLoading();
      },
      customClass: {
        popup: 'rounded-3xl shadow-2xl',
      },
    });
  },

  close: () => {
    Swal.close();
  },
};

export default Swal;