import { useState, type FormEvent } from 'react';
import { KeyRound, LogIn, UserPlus } from 'lucide-react';
import { BrandEmblemIcon } from '@/components/icons/MagizoologistIcons';
import { AmbientMotes } from '@/components/layout/AmbientMotes';
import { getSupabaseClient } from '@/core/backend/supabaseClient';
import { useAuthStore } from '@/state/useAuthStore';

type AuthMode = 'login' | 'register' | 'reset';

export function AuthGatePage() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');

  const isLoading = useAuthStore((state) => state.isLoading);
  const statusMessage = useAuthStore((state) => state.statusMessage);
  const signIn = useAuthStore((state) => state.signIn);
  const signUp = useAuthStore((state) => state.signUp);
  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset);
  const clearStatusMessage = useAuthStore((state) => state.clearStatusMessage);

  const isConfigured = Boolean(getSupabaseClient());

  const switchMode = (next: AuthMode) => {
    setMode(next);
    clearStatusMessage();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;

    if (mode === 'login') {
      await signIn(cleanEmail, password);
    } else if (mode === 'register') {
      await signUp(cleanEmail, password, displayName.trim());
    } else {
      await requestPasswordReset(cleanEmail);
    }
  };

  return (
    <div
      className="app-shell"
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        position: 'relative',
      }}
    >
      <div
        className="shell-backdrop"
        style={{
          backgroundImage: `url(${import.meta.env.BASE_URL}assets/sanctuary-backdrop.jpg)`,
        }}
        aria-hidden="true"
      />
      <AmbientMotes />

      <div
        className="arcane-card"
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: 440,
          padding: '28px 26px',
          background: 'rgba(10, 20, 19, 0.88)',
          backdropFilter: 'blur(16px)',
          borderColor: 'rgba(217, 179, 108, 0.35)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
          gap: 16,
        }}
      >
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <BrandEmblemIcon style={{ width: 46, height: 46, color: 'var(--accent-gold)' }} />
          <h1
            style={{
              fontFamily: "'Cinzel', serif",
              fontSize: 24,
              letterSpacing: '0.12em',
              color: 'var(--accent-gold-bright)',
              margin: 0,
            }}
          >
            MAGIZOOLOGIST
          </h1>
          <p className="arcane-card-text" style={{ margin: 0, fontSize: 13.5 }}>
            Inicia sesión para entrar a tu santuario, explorar regiones y guardar tu progreso en la nube.
          </p>
        </div>

        <div className="tab-switch" role="tablist" aria-label="Acceso de cuenta" style={{ width: '100%' }}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'tab-switch-btn active' : 'tab-switch-btn'}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => switchMode('login')}
          >
            <LogIn size={14} /> Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'tab-switch-btn active' : 'tab-switch-btn'}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => switchMode('register')}
          >
            <UserPlus size={14} /> Registrarse
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'reset'}
            className={mode === 'reset' ? 'tab-switch-btn active' : 'tab-switch-btn'}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => switchMode('reset')}
          >
            <KeyRound size={14} /> Clave
          </button>
        </div>

        {!isConfigured && (
          <div className="feedback-banner error" style={{ margin: 0 }}>
            El servicio de cuentas no está disponible en este momento. Inténtalo más tarde.
          </div>
        )}

        {statusMessage && (
          <div
            className={statusMessage.ok ? 'feedback-banner' : 'feedback-banner error'}
            style={{ margin: 0 }}
          >
            {statusMessage.text}
          </div>
        )}

        <form
          onSubmit={(e) => void handleSubmit(e)}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          {mode === 'register' && (
            <div className="filter-field">
              <label htmlFor="auth-display-name" className="filter-label">
                Nombre de jugador
              </label>
              <input
                id="auth-display-name"
                type="text"
                className="filter-select"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ej. Albus, Iris..."
              />
            </div>
          )}

          <div className="filter-field">
            <label htmlFor="auth-email" className="filter-label">
              Correo electrónico
            </label>
            <input
              id="auth-email"
              type="email"
              className="filter-select"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
            />
          </div>

          {mode !== 'reset' && (
            <div className="filter-field">
              <label htmlFor="auth-password" className="filter-label">
                Contraseña
              </label>
              <input
                id="auth-password"
                type="password"
                className="filter-select"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
              />
            </div>
          )}

          <button
            type="submit"
            className="btn-arcane"
            disabled={isLoading || !isConfigured}
            style={{ width: '100%', justifyContent: 'center', marginTop: 4, padding: '10px 16px' }}
          >
            {isLoading
              ? 'Conectando...'
              : mode === 'login'
                ? 'Entrar al Santuario'
                : mode === 'register'
                  ? 'Crear cuenta'
                  : 'Enviar enlace de recuperación'}
          </button>
        </form>
      </div>
    </div>
  );
}
