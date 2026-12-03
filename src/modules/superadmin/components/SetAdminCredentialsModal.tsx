import React, { useState, useEffect } from 'react';
import { KeyRound, Copy, Check, Eye, EyeOff, RefreshCw, Smartphone, Mail, User } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { showAlert } from '../../../utils/alert';
import { superAdminApi } from '../../../api/superAdmin.api';

interface SetAdminCredentialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetUser: {
    id?: string;
    _id?: string;
    name: string;
    email: string;
    mobile?: string;
    regId?: string;
    role?: string;
  } | null;
  onSuccess?: () => void;
}

export const SetAdminCredentialsModal: React.FC<SetAdminCredentialsModalProps> = ({
  isOpen,
  onClose,
  targetUser,
  onSuccess,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedCredentials, setSavedCredentials] = useState<{
    identifier: string;
    email: string;
    mobile?: string;
    regId?: string;
    password?: string;
  } | null>(null);

  useEffect(() => {
    if (targetUser) {
      setName(targetUser.name || '');
      setEmail(targetUser.email || '');
      setMobile(targetUser.mobile || '');
      setPassword('');
      setSavedCredentials(null);
      setCopied(false);
    }
  }, [targetUser]);

  if (!targetUser) return null;

  const targetId = targetUser.id || targetUser._id || '';

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    result += '!9A';
    setPassword(result);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password && password.length < 6) {
      showAlert.warning('त्रुटि', 'पासवर्ड कम से कम 6 अक्षरों का होना आवश्यक है।');
      return;
    }

    setIsSaving(true);
    try {
      await superAdminApi.setAdminCredentials(targetId, {
        name,
        email,
        mobile,
        password: password ? password : undefined,
      });

      setSavedCredentials({
        identifier: email || mobile || targetUser.regId || '',
        email,
        mobile,
        regId: targetUser.regId,
        password: password || 'अपरिवर्तित (Unchanged)',
      });

      showAlert.success(
        'सफलतापूर्वक अपडेट किया गया',
        `${name} के लॉगिन क्रेडेंशियल व पासवर्ड सफलतापूर्वक सेट हो गए हैं।`,
      );

      if (onSuccess) onSuccess();
    } catch (err: any) {
      showAlert.error('त्रुटि', err.message || 'क्रेडेंशियल अपडेट करने में विफल');
    } finally {
      setIsSaving(false);
    }
  };

  const copyToClipboard = () => {
    if (!savedCredentials) return;
    const textToCopy = `*दमामी समाज पोर्टल - एडमिन लॉगिन विवरण*
----------------------------------------
👤 नाम: ${name}
🆔 लॉगिन ID (ईमेल): ${savedCredentials.email}
📱 मोबाइल: ${savedCredentials.mobile || 'एन/ए'}
🔖 पंजीकरण क्रमांक (RegId): ${savedCredentials.regId || 'एन/ए'}
🔑 पासवर्ड: ${savedCredentials.password}
🌐 पोर्टल लिंक: ${window.location.origin}/login
----------------------------------------
कृपया पोर्टल पर जाकर लॉगिन करें और अपनी सुविधा अनुसार पासवर्ड बदलें।`;

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
    showAlert.success('कॉपी किया गया', 'लॉगिन विवरण क्लिपबोर्ड पर कॉपी कर लिया गया है। इसे WhatsApp/SMS पर भेज सकते हैं।');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`🔑 लॉगिन क्रेडेंशियल व पासवर्ड सेट करें`}
      maxWidth="lg"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-amber-600 text-white shrink-0 shadow-sm">
            <KeyRound size={22} />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-950">{targetUser.name}</p>
            <p className="text-xs text-amber-800">
              भूमिका: <span className="font-semibold">{targetUser.role || 'ADMIN'}</span>
              {targetUser.regId ? ` • RegId: ${targetUser.regId}` : ''}
            </p>
          </div>
        </div>

        {savedCredentials ? (
          <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/70 p-5 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                <Check className="text-emerald-600" size={18} />
                नया लॉगिन विवरण तैयार है (Ready to share):
              </span>
              <button
                type="button"
                onClick={copyToClipboard}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-emerald-800 transition"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'कॉपी हो गया' : 'WhatsApp/SMS हेतु कॉपी करें'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-white p-4 rounded-xl border border-emerald-100 shadow-sm">
              <div>
                <span className="text-slate-500 font-medium">लॉगिन ईमेल:</span>
                <p className="font-mono font-bold text-slate-900 break-all">{savedCredentials.email}</p>
              </div>
              <div>
                <span className="text-slate-500 font-medium">मोबाइल नंबर:</span>
                <p className="font-mono font-bold text-slate-900">{savedCredentials.mobile || 'एन/ए'}</p>
              </div>
              <div>
                <span className="text-slate-500 font-medium">RegId:</span>
                <p className="font-mono font-bold text-teal-700">{savedCredentials.regId || 'एन/ए'}</p>
              </div>
              <div>
                <span className="text-slate-500 font-medium">सेट किया गया पासवर्ड:</span>
                <p className="font-mono font-bold text-rose-600">{savedCredentials.password}</p>
              </div>
            </div>

            <p className="text-[11px] text-emerald-800">
              💡 एडमिन ऊपर दिए गए किसी भी आईडेंटिफायर (ईमेल / मोबाइल / RegId) और इस पासवर्ड से <strong>{window.location.origin}/login</strong> पर तुरंत लॉगिन कर सकता है।
            </p>
          </div>
        ) : null}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              एडमिन का नाम (Full Name)
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                placeholder="उदा. राहुल दमामी"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                लॉगिन ईमेल (Login Email)
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  placeholder="admin@damamisamaj.org"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                मोबाइल नंबर (Mobile Number)
              </label>
              <div className="relative">
                <Smartphone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  maxLength={10}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  placeholder="9876543210"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                नया पासवर्ड सेट करें (Set / Reset Password)
              </label>
              <button
                type="button"
                onClick={generateRandomPassword}
                className="flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline"
              >
                <RefreshCw size={12} />
                🎲 रैंडम पासवर्ड बनाएं
              </button>
            </div>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="नया पासवर्ड दर्ज करें (खाली छोड़ें यदि नहीं बदलना)"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm font-mono text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              * पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
            >
              बंद करें
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 rounded-xl bg-teal-800 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-teal-900 transition disabled:opacity-50"
            >
              {isSaving ? 'सुरक्षित कर रहे हैं...' : 'पासवर्ड व विवरण सुरक्षित करें'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
