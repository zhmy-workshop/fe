import { FormEvent, useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { AuthUser } from '../types/map';
import { Dictionary } from '../i18n/translations';
import { ApiError, loginUser, registerUser } from '../services/api';

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  t: Dictionary;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthModal({
  open,
  initialMode,
  t,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user =
        mode === 'register'
          ? await registerUser({
              name: name.trim(),
              email: email.trim(),
              password,
            })
          : await loginUser({
              email: email.trim(),
              password,
            });
      setPassword('');
      onAuthenticated(user);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) setError(t.authErrInvalid);
        else if (err.status === 409) setError(t.authErrExists);
        else if (err.status === 429) setError(t.authErrRateLimit);
        else setError(t.authErrGeneric);
      } else {
        setError(t.authErrNetwork);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="auth-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        <div className="auth-modal-head">
          <div className="auth-modal-title-wrap">
            <span className="auth-modal-icon" aria-hidden="true">
              <Lock size={16} />
            </span>
            <h3 id="auth-modal-title">
              {mode === 'login' ? t.authModalTitleLogin : t.authModalTitleRegister}
            </h3>
          </div>
          <button
            type="button"
            className="icon-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            {t.authTabLogin}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            {t.authTabRegister}
          </button>
        </div>

        <form className="auth-form" onSubmit={(e) => void handleSubmit(e)}>
          {mode === 'register' && (
            <label className="auth-field">
              <span>{t.authNameLabel}</span>
              <input
                type="text"
                required
                minLength={1}
                maxLength={100}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.authNamePlaceholder}
              />
            </label>
          )}

          <label className="auth-field">
            <span>{t.authEmailLabel}</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.authEmailPlaceholder}
            />
          </label>

          <label className="auth-field">
            <span>{t.authPasswordLabel}</span>
            <input
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              maxLength={128}
              autoComplete={
                mode === 'register' ? 'new-password' : 'current-password'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {mode === 'register' && (
              <small className="auth-hint">{t.authPasswordHint}</small>
            )}
          </label>

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="btn-primary full" disabled={busy}>
            {busy
              ? t.authSubmitting
              : mode === 'login'
                ? t.authSubmitLogin
                : t.authSubmitRegister}
          </button>
        </form>

        <button
          type="button"
          className="auth-switch-link"
          onClick={() => {
            setMode((m) => (m === 'login' ? 'register' : 'login'));
            setError(null);
          }}
        >
          {mode === 'login' ? t.authSwitchToRegister : t.authSwitchToLogin}
        </button>
      </div>
    </div>
  );
}
