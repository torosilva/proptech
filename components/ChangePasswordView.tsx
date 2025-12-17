import React, { useState } from 'react';
import { updateUserPassword, logout } from '../services/firebase';

export const ChangePasswordView: React.FC = () => {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (newPassword.length < 6) {
            setError("La contraseña debe tener al menos 6 caracteres.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Las contraseñas no coinciden.");
            return;
        }

        setIsLoading(true);
        try {
            await updateUserPassword(newPassword);
            // App.tsx will detect the change in user state (forcePasswordReset: false) via realtime update or page reload
            // However, since we updated Firestore, we might need to trigger a re-fetch or just let the auth subscription handle it if we were listening to document changes.
            // In firebase.ts subscribeToAuthChanges listens to onAuthStateChanged, which triggers on user reload, but maybe not on doc update unless we listen to the doc.
            // But updateUserPassword updates the docs, so the next time we fetch user it will be fine.
            // For immediate effect we might need to reload or manually update local state.
            window.location.reload();
        } catch (err: any) {
            console.error("Error setting password:", err);
            setError("Error al actualizar la contraseña. Intenta de nuevo.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md p-8 border border-slate-700">
                <div className="text-center mb-6">
                    <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-3">
                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h2 className="text-xl font-bold text-slate-800 dark:text-white">Cambio de Contraseña Requerido</h2>
                    <p className="text-sm text-slate-500 mt-2">Por seguridad, debes cambiar tu contraseña temporal antes de continuar.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Nueva Contraseña</label>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white"
                            placeholder="Mínimo 6 caracteres"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Confirmar Contraseña</label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white"
                            placeholder="Repite la contraseña"
                            required
                        />
                    </div>

                    {error && (
                        <div className="bg-red-50 text-red-600 p-3 rounded-lg text-xs text-center border border-red-200">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors flex justify-center"
                    >
                        {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Actualizar Contraseña'}
                    </button>

                    <button
                        type="button"
                        onClick={() => logout().then(() => window.location.reload())}
                        className="w-full text-slate-500 text-xs hover:text-slate-400 mt-2"
                    >
                        Cancelar y cerrar sesión
                    </button>
                </form>
            </div>
        </div>
    );
};
