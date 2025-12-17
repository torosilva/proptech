
import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { api } from '../../services/api';

interface ResidentDashboardProps {
    user: User;
}

export const ResidentDashboard: React.FC<ResidentDashboardProps> = ({ user }) => {
    const [activeTab, setActiveTab] = useState<'HOME' | 'VISITORS' | 'FINANCE' | 'PACKAGES'>('HOME');
    const [visitors, setVisitors] = useState<any[]>([]);
    const [newVisitor, setNewVisitor] = useState({ name: '', date: '' });

    // Mock Data for Finance/Packages if API not ready
    const balance = 1500.50;
    const nextPaymentDue = '2025-01-05';

    useEffect(() => {
        if (activeTab === 'VISITORS' && user.unitId) {
            loadVisitors();
        }
    }, [activeTab]);

    const loadVisitors = async () => {
        if (!user.unitId) return;
        try {
            // @ts-ignore
            const data = await api.getVisitors(user.unitId);
            setVisitors(data);
        } catch (e) {
            console.error("Failed to load visitors", e);
        }
    };

    const handleCreateVisitor = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user.unitId) {
            alert("No tienes una unidad asignada para recibir visitas.");
            return;
        }
        try {
            // @ts-ignore
            await api.createVisitor({
                hostUnitId: user.unitId,
                visitorName: newVisitor.name,
                date: newVisitor.date
            });
            await loadVisitors();
            setNewVisitor({ name: '', date: '' });
            alert("Código QR generado exitosamente");
        } catch (e) {
            alert("Error al generar visita");
        }
    };

    const renderHome = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {/* Quick Balance Card */}
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <p className="text-slate-500 text-sm">Estado de Cuenta</p>
                        <h3 className="text-2xl font-bold text-slate-800 dark:text-white">${balance.toFixed(2)}</h3>
                    </div>
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">💰</div>
                </div>
                <p className="text-xs text-slate-400">Próximo vencimiento: {nextPaymentDue}</p>
                <button
                    onClick={() => setActiveTab('FINANCE')}
                    className="w-full mt-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
                >
                    Ver Detalles
                </button>
            </div>

            {/* Quick Visitor Access */}
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <p className="text-slate-500 text-sm">Visitas Activas</p>
                        <h3 className="text-2xl font-bold text-slate-800 dark:text-white">{visitors.filter(v => v.status === 'PENDING').length}</h3>
                    </div>
                    <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">🎫</div>
                </div>
                <button
                    onClick={() => setActiveTab('VISITORS')}
                    className="w-full mt-auto py-2 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                    Gestionar Accesos
                </button>
            </div>

            {/* Packages */}
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <p className="text-slate-500 text-sm">Paquetería</p>
                        <h3 className="text-2xl font-bold text-slate-800 dark:text-white">0</h3>
                    </div>
                    <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">📦</div>
                </div>
                <p className="text-xs text-slate-400">No tienes paquetes pendientes.</p>
            </div>
        </div>
    );

    const renderVisitors = () => (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in pb-10">
            {/* Create Visitor Form */}
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h3 className="font-bold text-lg mb-4 text-slate-800 dark:text-white">Nuevo Acceso QR</h3>
                <form onSubmit={handleCreateVisitor} className="space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Nombre del Visitante</label>
                        <input
                            className="w-full p-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                            value={newVisitor.name}
                            onChange={e => setNewVisitor({ ...newVisitor, name: e.target.value })}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Fecha de Visita</label>
                        <input
                            type="date"
                            className="w-full p-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                            value={newVisitor.date}
                            onChange={e => setNewVisitor({ ...newVisitor, date: e.target.value })}
                            required
                        />
                    </div>
                    <button type="submit" className="w-full py-2 bg-purple-600 text-white rounded-lg font-bold hover:bg-purple-700 transition shadow-lg shadow-purple-900/20">
                        Generar QR
                    </button>
                </form>
            </div>

            {/* Visitors List */}
            <div className="lg:col-span-2 space-y-4">
                <h3 className="font-bold text-lg text-slate-800 dark:text-white">Historial de Accesos</h3>
                {visitors.length === 0 ? (
                    <div className="text-center p-10 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-300">
                        <p className="text-slate-400">No hay visitas registradas.</p>
                    </div>
                ) : (
                    visitors.map(v => (
                        <div key={v.id} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center group hover:shadow-md transition">
                            <div>
                                <h4 className="font-bold text-slate-800 dark:text-white">{v.visitor_name}</h4>
                                <p className="text-xs text-slate-500">Fecha: {new Date(v.date).toLocaleDateString()}</p>
                            </div>
                            <div className="text-right">
                                <div className="text-2xl font-mono font-bold tracking-widest text-slate-800 dark:text-white bg-slate-100 dark:bg-slate-700 px-3 py-1 rounded">
                                    {v.access_code}
                                </div>
                                <span className={`text-[10px] uppercase font-bold ${v.status === 'PENDING' ? 'text-green-500' : 'text-slate-400'}`}>
                                    {v.status === 'PENDING' ? 'Activo' : v.status}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Hola, {user.name.split(' ')[0]} 👋</h2>
                    <p className="text-slate-500">Bienvenido a tu hogar.</p>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex space-x-1 bg-slate-200 dark:bg-slate-800 p-1 rounded-lg w-fit">
                {['HOME', 'VISITORS', 'FINANCE', 'PACKAGES'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab as any)}
                        className={`px-4 py-2 text-xs font-bold rounded-md transition-colors ${activeTab === tab
                            ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
                            }`}
                    >
                        {tab === 'HOME' ? '🏠 Inicio' : tab === 'VISITORS' ? '🎫 Visitas' : tab === 'FINANCE' ? '💰 Pagos' : '📦 Paquetes'}
                    </button>
                ))}
            </div>

            {/* Dynamic Content */}
            <div className="min-h-[400px]">
                {activeTab === 'HOME' && renderHome()}
                {activeTab === 'VISITORS' && renderVisitors()}
                {activeTab === 'FINANCE' && <div className="p-10 text-center text-slate-400">Módulo de Pagos en construcción</div>}
                {activeTab === 'PACKAGES' && <div className="p-10 text-center text-slate-400">Módulo de Paquetería en construcción</div>}
            </div>
        </div>
    );
};
