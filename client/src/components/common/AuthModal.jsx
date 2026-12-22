import { Loader2, Lock, Mail, User, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../services/api';
import { AlertBanner } from '../common/AlertBanner';
import { BrandLogo } from '../common/BrandLogo';
import { FormInput } from '../common/FormInput';

export function AuthModal({ isOpen, initialMode = 'login', onClose, onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  function switchMode(nextMode) {
    setMode(nextMode);
    setFieldErrors({});
    setServerError('');
  }

  function validate() {
    const errors = {};
    const trimmedEmail = email.trim();

    if (mode === 'register') {
      const trimmedName = name.trim();
      if (!trimmedName) errors.name = 'Full name is required';
      else if (trimmedName.length < 2) errors.name = 'Name must be at least 2 characters';
      else if (trimmedName.length > 80) errors.name = 'Name cannot exceed 80 characters';
    }

    if (!trimmedEmail) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!password) errors.password = 'Password is required';
    else if (mode === 'register') {
      if (password.length < 8) errors.password = 'Password must be at least 8 characters';
      else if (new TextEncoder().encode(password).length > 72) {
        errors.password = 'Password cannot exceed 72 bytes';
      }
      if (confirmPassword !== password) {
        errors.confirmPassword = 'Passwords do not match';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await register({ name: name.trim(), email: email.trim(), password });
      }
      onSuccess?.();
    } catch (error) {
      setServerError(
        getApiErrorMessage(
          error,
          mode === 'login' ? 'Invalid email or password.' : 'Unable to create your account.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B18]/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-md rounded-lg border border-[var(--line)] bg-[var(--bg)] p-6 shadow-sm sm:p-7"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div>
            <BrandLogo size="sm" />
            <h2
              id="auth-modal-title"
              className="font-serif-editorial mt-3 text-xl font-medium text-[var(--ink)]"
            >
              {mode === 'login' ? 'Sign in to save your commitment' : 'Create your free account'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--muted)]">
              {mode === 'login'
                ? 'Your commitments and email reminders sync to your account.'
                : 'Start organizing your commitments and email reminders.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in modal"
            className="rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
          <AlertBanner variant="error" message={serverError} />

          {mode === 'register' && (
            <FormInput
              id="modal-name"
              label="Full name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Harsh Sharma"
              autoComplete="name"
              icon={User}
              error={fieldErrors.name}
              disabled={submitting}
            />
          )}

          <FormInput
            id="modal-email"
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            icon={Mail}
            error={fieldErrors.email}
            disabled={submitting}
          />

          <FormInput
            id="modal-password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            icon={Lock}
            error={fieldErrors.password}
            disabled={submitting}
          />

          {mode === 'register' && (
            <FormInput
              id="modal-confirm-password"
              label="Confirm password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              icon={Lock}
              error={fieldErrors.confirmPassword}
              disabled={submitting}
            />
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                ? 'Sign in & continue'
                : 'Create account & continue'}
            </span>
          </button>
        </form>

        <p className="mt-5 text-center text-[13px] text-[var(--muted)]">
          {mode === 'login' ? (
            <>
              New to CommitMate?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                Create a free account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
