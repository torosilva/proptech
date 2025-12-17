import React, { useState } from 'react';
import { signInWithGoogle, loginWithEmail, resetPassword } from '../services/firebase';
import { User } from '../types';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEmailAuth, setIsEmailAuth] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showForgotPass, setShowForgotPass] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const user = await loginWithEmail(email, password);
      onLoginSuccess(user);
    } catch (err: any) {
      console.error("Email Login Failed:", err);
      setError('Error: Credenciales inválidas o usuario no encontrado.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Por favor ingresa tu correo electrónico.");
      return;
    }
    setIsLoading(true);
    try {
      await resetPassword(email);
      setResetSent(true);
      setError(null);
    } catch (err: any) {
      console.error("Reset Password Failed:", err);
      setError("Error al enviar correo de recuperación. Verifica el email.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const user = await signInWithGoogle();
      onLoginSuccess(user);
    } catch (err: any) {
      console.error("Login Failed:", err);
      // Detección básica de error de configuración común
      if (err.code === 'auth/invalid-api-key' || err.code === 'auth/configuration-not-found') {
        setError('Error de Configuración: Falta configurar la API Key en services/firebase.ts');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('El usuario cerró la ventana de inicio de sesión.');
      } else {
        setError(`Error: ${err.message || 'Desconocido'}`);
        console.error("Full error:", err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute -top-1/2 -left-1/4 w-[1000px] h-[1000px] rounded-full bg-blue-600/20 blur-3xl"></div>
        <div className="absolute -bottom-1/2 -right-1/4 w-[800px] h-[800px] rounded-full bg-indigo-600/20 blur-3xl"></div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-8 z-10 animate-fade-in-up border border-slate-700">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center font-bold text-3xl text-white mx-auto mb-4 shadow-lg shadow-blue-900/50">
            M
          </div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">MacarenaPropTech<span className="text-blue-500">AI</span></h1>
          <p className="text-slate-500 text-sm mt-2">Plataforma Integral de Gestión Inmobiliaria</p>
        </div>

        <div className="space-y-6">

          {/* Auth Method Toggles */}
          {!showForgotPass && (
            <div className="flex p-1 bg-slate-100 dark:bg-slate-700 rounded-lg mb-6">
              <button
                onClick={() => setIsEmailAuth(false)}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${!isEmailAuth ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
              >
                Google
              </button>
              <button
                onClick={() => setIsEmailAuth(true)}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${isEmailAuth ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
              >
                Correo
              </button>
            </div>
          )}

          {showForgotPass ? (
            <div className="space-y-4 animate-fade-in">
              <div className="text-center mb-4">
                <h3 className="font-semibold text-slate-700 dark:text-white">Recuperar Contraseña</h3>
                <p className="text-xs text-slate-500">Te enviaremos un enlace de recuperación.</p>
              </div>

              {!resetSent ? (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Correo Electrónico</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      placeholder="ejemplo@empresa.com"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors flex justify-center"
                  >
                    {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Enviar Enlace'}
                  </button>
                </form>
              ) : (
                <div className="bg-green-50 text-green-700 p-4 rounded-lg text-sm text-center">
                  ✅ ¡Correo enviado! Revisa tu bandeja de entrada.
                </div>
              )}

              <button
                onClick={() => { setShowForgotPass(false); setResetSent(false); }}
                className="w-full text-slate-500 text-xs hover:underline mt-4"
              >
                Volver al inicio de sesión
              </button>
            </div>
          ) : isEmailAuth ? (
            <form onSubmit={handleEmailLogin} className="space-y-4 animate-fade-in">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="ejemplo@empresa.com"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Contraseña</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>

              <div className="flex justify-end">
                <button type="button" onClick={() => setShowForgotPass(true)} className="text-xs text-blue-600 hover:underline">
                  ¿Olvidaste tu contraseña?
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors flex justify-center shadow-lg shadow-blue-600/20"
              >
                {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Iniciar Sesión'}
              </button>
            </form>
          ) : (
            <button
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-700 font-medium py-3 px-4 rounded-lg border border-slate-300 transition-all shadow-sm hover:shadow-md disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin"></div>
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              <span>{isLoading ? 'Conectando...' : 'Iniciar sesión con Google'}</span>
            </button>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-xs text-center border border-red-200 animate-fade-in">
              {error}
            </div>
          )}

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-700"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white dark:bg-slate-800 text-slate-500">Microservicios Activos</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center opacity-60">
            <div className="flex flex-col items-center gap-1">
              <span className="text-xl">🛠️</span>
              <span className="text-[10px] text-slate-400">Mnt</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-xl">💰</span>
              <span className="text-[10px] text-slate-400">Fin</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-xl">🤖</span>
              <span className="text-[10px] text-slate-400">AI</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-xl">🗓️</span>
              <span className="text-[10px] text-slate-400">Res</span>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center text-xs text-slate-400">
          <p>© 2024 MacarenaPropTech AI. Todos los derechos reservados.</p>
        </div>
      </div>
    </div>
  );
};