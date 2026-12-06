import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from 'firebase/auth';
import { CheckCircle2, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { ASSETS } from '../data/defaults';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: User, isNewRegistration: boolean) => void;
}

type AuthMode = 'login' | 'register' | 'reset';

function mapFirebaseAuthError(codeOrMessage: string): string {
  if (codeOrMessage.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). You can continue with Google right now.';
  }
  if (codeOrMessage.includes('auth/invalid-credential') || codeOrMessage.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (codeOrMessage.includes('auth/user-not-found')) {
    return 'No account found with this email. Switch to Create Account to register.';
  }
  if (codeOrMessage.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In instead.';
  }
  if (codeOrMessage.includes('auth/weak-password')) {
    return 'Please choose a password with at least 6 characters.';
  }
  if (codeOrMessage.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before finishing.';
  }
  return 'Authentication could not be completed. Please try again.';
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [infoText, setInfoText] = useState('');

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setErrorText('');
    setInfoText('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      onSuccess(result.user, false);
      onClose();
    } catch (err) {
      setErrorText(mapFirebaseAuthError(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorText('');
    setInfoText('');

    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setInfoText('Password reset email sent. Check your inbox and return to sign in.');
        setBusy(false);
        return;
      }

      if (mode === 'register') {
        if (fullName.trim().length < 2) {
          setErrorText('Please enter your full name.');
          setBusy(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Verification email delivery may be rate-limited; proceed cleanly
        }
        onSuccess(cred.user, true);
        onClose();
        return;
      }

      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      onSuccess(cred.user, false);
      onClose();
    } catch (err) {
      setErrorText(mapFirebaseAuthError(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="KLORIX Member Authentication"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#0D131F] border border-[#00D2FF]/25 p-6 sm:p-7 space-y-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={ASSETS.brandIcon}
              alt="KLORIX"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain shrink-0"
            />
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                {mode === 'login'
                  ? 'Sign In to KLORIX'
                  : mode === 'register'
                  ? 'Create Member Account'
                  : 'Reset Password'}
              </h2>
              <p className="text-xs text-slate-400">
                Access your member portfolio, services, and controls
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#080B11] border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorText('');
              setInfoText('');
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[#00D2FF] text-[#080B11]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorText('');
              setInfoText('');
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-[#00D2FF] text-[#080B11]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Google One-Click Auth */}
        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="w-full py-2.5 px-4 rounded-lg bg-white hover:bg-slate-100 text-[#080B11] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="h-px flex-1 bg-slate-800" />
          <span>or use email</span>
          <span className="h-px flex-1 bg-slate-800" />
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleEmailSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Full Name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 focus:border-[#00D2FF] pl-10 pr-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg bg-[#080B11] border border-slate-700 focus:border-[#00D2FF] pl-10 pr-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-300">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setErrorText('');
                      setInfoText('');
                    }}
                    className="text-xs text-[#00D2FF] hover:text-[#00F2FE] cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 focus:border-[#00D2FF] pl-10 pr-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
            </div>
          )}

          {errorText && (
            <p className="text-xs text-[#FF884D] leading-relaxed" role="alert">
              {errorText}
            </p>
          )}

          {infoText && (
            <div className="flex items-start gap-2 text-xs text-[#00F2FE]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoText}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In with Email'
              : mode === 'register'
              ? 'Create Account'
              : 'Send Reset Email'}
          </button>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-center text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
