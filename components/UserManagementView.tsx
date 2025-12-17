import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { User, UserRole } from '../types';
import { emailService } from '../services/emailService';

const ROLES: { value: UserRole; label: string }[] = [
    { value: 'SUPER_ADMIN', label: 'Super Admin (Proptech)' },
    { value: 'ADMIN_BUILDING', label: 'Admin Edificio' },
    { value: 'RESIDENT', label: 'Residente (Inquilino/Propietario)' },
    { value: 'Administrador', label: 'Administrador (Legacy)' },
    { value: 'Propietario', label: 'Propietario' },
    { value: 'Inquilino', label: 'Inquilino' },
];

export const UserManagementView: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [emailSending, setEmailSending] = useState(false);
    const [tempPassword, setTempPassword] = useState<string | null>(null);
    const [createdUser, setCreatedUser] = useState<{ name: string, email: string } | null>(null);

    // Properties Data
    const [properties, setProperties] = useState<any[]>([]);
    const [selectedBuilding, setSelectedBuilding] = useState<string>('');

    // Edit Mode State
    const [editingId, setEditingId] = useState<string | null>(null);

    const [newUser, setNewUser] = useState<Partial<User> & { unitId?: string }>({
        role: 'RESIDENT',
        name: '',
        email: '',
        phone: '',
        unitId: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            // @ts-ignore
            const [fetchedUsers, fetchedProperties] = await Promise.all([
                api.getUsers(),
                api.getProperties()
            ]);
            setUsers(fetchedUsers);
            setProperties(fetchedProperties);
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenCreate = () => {
        setEditingId(null);
        setNewUser({ role: 'RESIDENT', name: '', email: '', phone: '', unitId: '' });
        setSelectedBuilding('');
        setTempPassword(null);
        setCreatedUser(null);
        setIsModalOpen(true);
    };

    const handleOpenEdit = (user: any) => {
        setEditingId(user.id);
        setSelectedBuilding(user.building_id || '');
        setNewUser({
            role: user.role,
            name: user.name,
            email: user.email || '',
            phone: user.phone || '',
            unitId: user.unit_id || ''
        });
        setTempPassword(null);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string, name: string) => {
        if (!window.confirm(`¿Estás seguro de que quieres eliminar al usuario ${name}? Esta acción es irreversible.`)) {
            return;
        }
        try {
            await api.deleteUser(id);
            alert('Usuario eliminado');
            fetchData();
        } catch (error) {
            console.error(error);
            alert('Error al eliminar usuario');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newUser.name || !newUser.role || !newUser.email) return;

        try {
            if (editingId) {
                // UPDATE
                await api.updateUser(editingId, newUser);
                alert('Usuario actualizado correctamente');
                setIsModalOpen(false);
            } else {
                // CREATE
                const result = await api.createUser({
                    email: newUser.email,
                    name: newUser.name,
                    role: newUser.role as UserRole,
                    phone: newUser.phone,
                    unitId: newUser.unitId
                });

                setTempPassword(result.tempPassword);
                setCreatedUser({ name: newUser.name, email: newUser.email });
            }

            fetchData();

            if (!editingId) {
                setNewUser({ role: 'RESIDENT', name: '', email: '', phone: '', unitId: '' });
                setSelectedBuilding('');
            }
        } catch (error: any) {
            console.error("Error saving user:", error);
            alert("Error: " + (error.message || "Desconocido"));
        }
    };

    const getRoleBadgeColor = (role: UserRole) => {
        switch (role) {
            case 'SUPER_ADMIN': return 'bg-purple-100 text-purple-800';
            case 'ADMIN_BUILDING': return 'bg-blue-100 text-blue-800';
            case 'RESIDENT': return 'bg-green-100 text-green-800';
            case 'Inquilino': return 'bg-green-100 text-green-800';
            case 'Propietario': return 'bg-blue-100 text-blue-800';
            default: return 'bg-slate-100 text-slate-800';
        }
    };

    // Filter units based on selected building
    const availableUnits = selectedBuilding
        ? properties.find(p => p.id === selectedBuilding)?.units || []
        : [];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Gestión de Usuarios (RBAC)</h2>
                    <p className="text-slate-500 text-sm">Administra roles, accesos y permisos.</p>
                </div>
                <button
                    onClick={handleOpenCreate}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                    Usuario Nuevo
                </button>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-slate-500">Cargando datos...</div>
                ) : (
                    <table className="w-full text-left text-sm text-slate-600 dark:text-slate-400">
                        <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 font-bold uppercase text-xs tracking-wider">
                            <tr>
                                <th className="px-6 py-4">Usuario</th>
                                <th className="px-6 py-4">Rol</th>
                                <th className="px-6 py-4">Contacto</th>
                                <th className="px-6 py-4 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {users.map((user) => (
                                <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                                    <td className="px-6 py-4 flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-500">
                                            {user.name.charAt(0)}
                                        </div>
                                        <div>
                                            <div className="font-bold text-slate-800 dark:text-white">{user.name}</div>
                                            <div className="text-xs text-slate-500">UID: {user.id.substring(0, 4)}...</div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${getRoleBadgeColor(user.role)}`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col">
                                            <span>{user.email || 'Sin correo'}</span>
                                            <span className="text-xs text-slate-400">{user.phone || 'Sin teléfono'}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right space-x-2">
                                        <button
                                            onClick={() => handleOpenEdit(user)}
                                            className="text-blue-600 hover:text-blue-800 font-medium text-xs bg-blue-50 px-2 py-1 rounded"
                                        >
                                            Editar
                                        </button>
                                        <button
                                            onClick={() => handleDelete(user.id, user.name)}
                                            className="text-red-600 hover:text-red-800 font-medium text-xs bg-red-50 px-2 py-1 rounded"
                                        >
                                            Eliminar
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
                        <h3 className="text-xl font-bold mb-4 text-slate-800 dark:text-white">
                            {tempPassword ? 'Usuario Creado Exitosamente' : (editingId ? 'Editar Usuario' : 'Nuevo Usuario')}
                        </h3>

                        {tempPassword ? (
                            <div className="space-y-4 animate-fade-in">
                                <p className="text-sm text-slate-600 dark:text-slate-300">
                                    El usuario ha sido creado. Comparte la contraseña temporal.
                                </p>
                                <div className="p-4 bg-slate-100 dark:bg-slate-900 rounded-lg flex items-center justify-between">
                                    <code className="text-lg font-mono font-bold text-blue-600 dark:text-blue-400 select-all">
                                        {tempPassword}
                                    </code>
                                    <button onClick={() => navigator.clipboard.writeText(tempPassword)} className="text-xs bg-white border px-2 py-1 rounded">Copiar</button>
                                </div>
                                <button
                                    disabled={emailSending}
                                    onClick={async () => {
                                        if (!createdUser?.email) return;
                                        setEmailSending(true);
                                        try {
                                            await emailService.sendWelcomeEmail(createdUser.name, createdUser.email, tempPassword);
                                            alert(`✅ Correo enviado`);
                                        } catch (e: any) {
                                            console.error(e);
                                            alert(`Error enviando correo: ${e.message || JSON.stringify(e)}`);
                                        }
                                        finally { setEmailSending(false); }
                                    }}
                                    className="w-full bg-green-600 text-white py-2 rounded-lg"
                                >
                                    {emailSending ? 'Enviando...' : 'Enviar Correo de Bienvenida'}
                                </button>
                                <button onClick={() => setIsModalOpen(false)} className="w-full text-center mt-2 text-slate-500 text-sm">Cerrar</button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre</label>
                                    <input type="text" required className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:text-white" value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                                    <input type="email" required className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:text-white" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Rol</label>
                                    <select className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:text-white" value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value as UserRole })}>
                                        {ROLES.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}
                                    </select>
                                </div>

                                {/* Property Selection */}
                                {(newUser.role === 'RESIDENT' || newUser.role === 'Inquilino' || newUser.role === 'Propietario') && (
                                    <>
                                        <div className="pt-2 border-t border-slate-100 dark:border-slate-700">
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Edificio</label>
                                            <select
                                                className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:text-white"
                                                value={selectedBuilding}
                                                onChange={e => {
                                                    setSelectedBuilding(e.target.value);
                                                    setNewUser({ ...newUser, unitId: '' }); // Reset unit when building changes
                                                }}
                                            >
                                                <option value="">Selecciona un Edificio</option>
                                                {properties.map((p: any) => (
                                                    <option key={p.id} value={p.id}>{p.name}</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Departamento / Unidad</label>
                                            <select
                                                className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:text-white"
                                                value={newUser.unitId}
                                                onChange={e => setNewUser({ ...newUser, unitId: e.target.value })}
                                                disabled={!selectedBuilding}
                                            >
                                                <option value="">Selecciona una Unidad</option>
                                                {availableUnits.map((u: any) => (
                                                    <option key={u.id} value={u.id}>
                                                        {u.number} {u.isOccupied ? '(Ocupado)' : ''}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </>
                                )}

                                <div className="flex justify-end gap-3 mt-6">
                                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editingId ? 'Guardar Cambios' : 'Crear Usuario'}</button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
