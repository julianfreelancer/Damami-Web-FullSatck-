import React, { useState } from 'react';
import { useNavigate } from '@/lib/router';
import {
  ShieldCheck,
  ArrowRight,
  Lock,
  Mail,
  ArrowLeft,
  KeyRound,
  Eye,
  EyeOff,
  Smartphone,
  CheckCircle2,
 Loader2 
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { showAlert } from '../../utils/alert';
import { authApi } from '../../api/auth.api';
import { Modal } from '../../components/common/Modal';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { language, t } = useLanguage();

  const [identifier, setIdentifier] = useState('superadmin@damamisamaj.org');
  const [password, setPassword] = useState('SuperAdmin@123456');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Forgot Password / OTP Reset Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSentInfo, setOtpSentInfo] = useState<{ targetMasked?: string; devOtp?: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      showAlert.warning(language === 'hi' ? 'अपूर्ण जानकारी' : 'Incomplete Details', language === 'hi' ? 'कृपया ईमेल/मोबाइल/RegId और पासवर्ड दर्ज करें।' : 'Please enter your Email/Mobile/Reg ID and Password.');
      return;
    }

    setLoading(true);
    try {
     const loggedUser = await login(identifier.trim(), 'ADMIN', password.trim());
     
      const userRole = loggedUser?.role || 'ADMIN';
      await showAlert.success(
        language === 'hi' ? 'लॉगिन सफल!' : 'Login Successful!',
        language === 'hi' ? `आपका स्वागत है, ${loggedUser?.name || ''}!` : `Welcome, ${loggedUser?.name || ''}!`,
      );

      if (userRole === 'SUPERADMIN') navigate('/superadmin/dashboard');
      else if (userRole === 'TEHSIL_ADMIN') navigate('/tehsil-admin/dashboard');
      else if (userRole === 'DISTRICT_ADMIN') navigate('/district-admin/dashboard');
      else if (userRole === 'ADMIN') navigate('/admin/dashboard');
      else navigate('/user/dashboard');
    } catch (err: any) {
      showAlert.close();
      await showAlert.error(
        language === 'hi' ? 'लॉगिन विफल' : 'Login Failed',
        err?.message || err?.response?.data?.message || (language === 'hi' ? 'गलत ईमेल/मोबाइल/RegId या पासवर्ड।' : 'Invalid credentials.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotIdentifier.trim()) {
      showAlert.warning('अपूर्ण जानकारी', 'कृपया अपना ईमेल, मोबाइल नंबर या RegId दर्ज करें।');
      return;
    }

    setOtpLoading(true);
    try {
      const res = await authApi.requestPasswordResetOtp(forgotIdentifier.trim());
      setOtpSentInfo({
        targetMasked: res.targetMasked,
        devOtp: res.devOtp,
      });
      setForgotStep(2);
      showAlert.success('OTP प्रेषित', res.message || '6-अंकों का OTP भेज दिया गया है।');
    } catch (err: any) {
      showAlert.error('त्रुटि', err?.response?.data?.message || err?.message || 'OTP भेजने में विफल');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResetPasswordWithOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim() || !newPassword.trim()) {
      showAlert.warning('अपूर्ण जानकारी', 'कृपया OTP और नया पासवर्ड दर्ज करें।');
      return;
    }
    if (newPassword !== confirmPassword) {
      showAlert.warning('पासवर्ड बेमेल', 'नया पासवर्ड और कन्फर्म पासवर्ड एक समान होने चाहिए।');
      return;
    }
    if (newPassword.length < 6) {
      showAlert.warning('कमजोर पासवर्ड', 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।');
      return;
    }

    setOtpLoading(true);
    try {
      const res = await authApi.verifyOtpAndResetPassword({
        identifier: forgotIdentifier.trim(),
        otp: otp.trim(),
        newPassword: newPassword.trim(),
      });

      showAlert.success('पासवर्ड रीसेट सफल', res.message || 'नया पासवर्ड सेट हो गया है। कृपया लॉगिन करें।');
      setIdentifier(forgotIdentifier.trim());
      setPassword(newPassword.trim());
      setShowForgotModal(false);
      setForgotStep(1);
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setOtpSentInfo(null);
    } catch (err: any) {
      showAlert.error('रीसेट विफल', err?.response?.data?.message || err?.message || 'अमान्य OTP या अनुरोध विफल');
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 grid place-items-center p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200/80">
        <header
          className="px-6 py-8 text-white text-center relative"
          style={{
            background: 'linear-gradient(95deg, #0b3c49 0%, #0f4c5c 52%, #244755 100%)',
          }}
        >
          <button
            type="button"
            onClick={() => navigate('/information')}
            className="absolute left-4 top-4 inline-flex items-center gap-1 text-xs font-bold text-white/85 hover:text-white transition bg-white/10 px-2.5 py-1.5 rounded-xl border border-white/20"
          >
            <ArrowLeft size={14} />
            {t.backToInfo}
          </button>

          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white/15 border border-white/20 backdrop-blur-md shadow-sm">
            <ShieldCheck size={26} />
          </div>
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white/90 mb-2">
            {t.securePortalTag}
          </span>
          <h2 className="text-2xl font-black">{t.loginTitle}</h2>
          <p className="mt-1 text-xs text-white/80">{t.appTitle}</p>
        </header>

        <form onSubmit={handleSubmit} className="px-6 py-6 sm:px-7 space-y-5">
          <div className="space-y-4">

            {/* Identifier */}
            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-slate-700">
                {t.identifierLabel}
              </label>

              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  placeholder={t.identifierPlaceholder}
                  className="
            w-full h-11
            rounded-xl
            border border-slate-200
            bg-slate-50
            pl-10 pr-4
            text-[13px] font-medium text-slate-800
            placeholder:text-slate-400
            outline-none
            transition-all duration-200
            focus:border-primary
            focus:bg-white
            focus:ring-4 focus:ring-primary/10
          "
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-slate-700">
                {t.passwordLabel}
              </label>

              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder={t.passwordPlaceholder}
                  className="
            w-full h-11
            rounded-xl
            border border-slate-200
            bg-slate-50
            pl-10 pr-11
            text-[13px] font-medium
            placeholder:text-slate-400
            outline-none
            transition-all duration-200
            focus:border-primary
            focus:bg-white
            focus:ring-4 focus:ring-primary/10
          "
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="
            absolute right-3.5 top-1/2 -translate-y-1/2
            text-slate-400
            hover:text-slate-700
            transition
          "
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Forgot Password */}
              <div className="flex justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setForgotIdentifier(identifier.trim());
                    setForgotStep(1);
                    setOtpSentInfo(null);
                    setShowForgotModal(true);
                  }}
                  className="
            text-[11px]
            font-semibold
            text-primary
            hover:text-primary-hover
            transition-colors
          "
                >
                  {language === 'hi' ? 'पासवर्ड भूल गए?' : 'Forgot Password?'}
                </button>
              </div>
            </div>
          </div>

          {/* Login Button */}
        <button
  type="submit"
  disabled={loading}
  className="
    w-full h-11
    flex items-center justify-center gap-2
    rounded-xl
    bg-primary
    text-[13px] font-bold text-white
    shadow-md shadow-primary/20
    transition-all duration-200
    hover:bg-primary-hover
    hover:shadow-lg hover:shadow-primary/25
    active:scale-[0.99]
    disabled:opacity-50
    disabled:cursor-not-allowed
  "
>
  {loading ? (
    <>
      <Loader2 size={17} className="animate-spin" />
      <span>{t.loading}</span>
    </>
  ) : (
    <>
      <span>{t.signInButton}</span>
      <ArrowRight size={16} />
    </>
  )}
</button>
        </form>
      </div>

      {/* Forgot Password & OTP Reset Modal */}
      <Modal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        title={language === 'hi' ? '🔑 पासवर्ड रीसेट व OTP सत्यापन' : '🔑 Password Reset & OTP Verification'}
        maxWidth="md"
      >
        <div className="space-y-4">
          {forgotStep === 1 ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <p className="text-xs text-slate-600">
                {language === 'hi' ? 'अपना पंजीकृत ईमेल, 10-अंकीय मोबाइल नंबर या RegId दर्ज करें। हम आपको 6-अंकों का सत्यापन कोड (OTP) भेजेंगे।' : 'Enter your registered email, 10-digit mobile number, or Reg ID to receive a 6-digit OTP.'}
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.identifierLabel}
                </label>
                <div className="relative">
                  <Smartphone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    required
                    placeholder={t.identifierPlaceholder}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={otpLoading}
                  className="flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2 text-xs font-bold text-white hover:bg-teal-800 transition disabled:opacity-50"
                >
                  {otpLoading ? (language === 'hi' ? 'OTP भेज रहे हैं...' : 'Sending OTP...') : (language === 'hi' ? 'OTP कोड भेजें' : 'Send OTP')}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResetPasswordWithOtp} className="space-y-4 animate-fadeIn">
              <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 text-xs text-teal-900 space-y-1">
                <p className="font-bold flex items-center gap-1">
                  <CheckCircle2 size={14} className="text-teal-700" />
                  {language === 'hi' ? 'OTP भेजा गया:' : 'OTP sent to:'} <span className="font-mono">{otpSentInfo?.targetMasked || forgotIdentifier}</span>
                </p>
                {otpSentInfo?.devOtp ? (
                  <p className="text-[11px] text-amber-900 bg-amber-100/80 px-2 py-1 rounded font-mono font-bold">
                    💡 {language === 'hi' ? 'परीक्षण हेतु आपका OTP कोड है:' : 'Dev test OTP:'} <span className="text-teal-900 text-sm">{otpSentInfo.devOtp}</span>
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {language === 'hi' ? '6-अंकों का OTP कोड दर्ज करें' : 'Enter 6-Digit OTP Code'}
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  required
                  placeholder="123456"
                  className="w-full tracking-widest text-center text-lg font-mono font-bold rounded-xl border border-teal-300 bg-teal-50/30 py-2 outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {language === 'hi' ? 'नया पासवर्ड' : 'New Password'}
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      placeholder={language === 'hi' ? 'कम से कम 6 अक्षर' : 'At least 6 characters'}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-10 text-sm font-mono outline-none focus:border-teal-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {language === 'hi' ? 'नया पासवर्ड दोबारा दर्ज करें' : 'Confirm New Password'}
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder={language === 'hi' ? 'पासवर्ड पुनः दर्ज करें' : 'Re-enter password'}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 px-3 text-sm font-mono outline-none focus:border-teal-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setForgotStep(1)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  {language === 'hi' ? '← पुनः OTP भेजें' : '← Resend OTP'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={otpLoading}
                    className="rounded-xl bg-teal-800 px-5 py-2 text-xs font-bold text-white hover:bg-teal-900 transition disabled:opacity-50"
                  >
                    {otpLoading ? (language === 'hi' ? 'सत्यापित कर रहे हैं...' : 'Verifying...') : (language === 'hi' ? 'पासवर्ड सुरक्षित करें' : 'Save Password')}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
};
