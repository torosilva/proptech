import React, { useState } from 'react';
import { Package } from '../types';
import { MOCK_PACKAGES } from '../constants';

export const PackageReceptionView: React.FC = () => {
    const [packages, setPackages] = useState<Package[]>(MOCK_PACKAGES);
    const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'COLLECTED'>('ALL');

    const filteredPackages = packages.filter(pkg => {
        if (filter === 'ALL') return true;
        return pkg.status === filter;
    });

    const getStatusColor = (status: Package['status']) => {
        switch (status) {
            case 'PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'COLLECTED': return 'bg-green-100 text-green-800 border-green-200';
            default: return 'bg-slate-100 text-slate-800';
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('es-MX', {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
        }).format(date);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Recepción de Paquetería</h2>
                    <p className="text-slate-500 text-sm">Gestiona la entrada y salida de paquetes para residentes.</p>
                </div>
                <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                    Registrar Paquete
                </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Pendientes</div>
                    <div className="text-3xl font-bold text-yellow-600">{packages.filter(p => p.status === 'PENDING').length}</div>
                </div>
                <div className="grid col-span-2 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-xl p-4 text-white relative overflow-hidden">
                    <div className="relative z-10">
                        <h3 className="font-bold text-lg">Control de Entregas</h3>
                        <p className="text-blue-100 text-sm opacity-80 max-w-md">Utiliza el escáner de códigos QR para agilizar la entrega a residentes verificados.</p>
                    </div>
                    <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-4 translate-y-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-32 w-32" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M4 3a2 2 0 100 4h12a2 2 0 100-4H4z" />
                            <path fillRule="evenodd" d="M3 8h14v7a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" clipRule="evenodd" />
                        </svg>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
                {(['ALL', 'PENDING', 'COLLECTED'] as const).map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filter === f
                                ? 'bg-blue-50 text-blue-600 dark:bg-slate-700 dark:text-blue-400'
                                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                            }`}
                    >
                        {f === 'ALL' ? 'Todos' : f === 'PENDING' ? 'Pendientes' : 'Entregados'}
                    </button>
                ))}
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <table className="w-full text-left text-sm text-slate-600 dark:text-slate-400">
                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 font-bold uppercase text-xs tracking-wider">
                        <tr>
                            <th className="px-6 py-4">Receptor</th>
                            <th className="px-6 py-4">Paquetería</th>
                            <th className="px-6 py-4">Recepción</th>
                            <th className="px-6 py-4">Estado</th>
                            <th className="px-6 py-4 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredPackages.map((pkg) => (
                            <tr key={pkg.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="font-bold text-slate-800 dark:text-white">{pkg.recipientName}</div>
                                    <div className="text-xs text-slate-500">Unidad: {pkg.recipientUnitId}</div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium text-slate-700 dark:text-slate-300">{pkg.courier}</span>
                                        {pkg.trackingNumber && (
                                            <span className="text-xs font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-slate-500">{pkg.trackingNumber}</span>
                                        )}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span>{formatDate(pkg.receptionDate)}</span>
                                        {pkg.collectedAt && (
                                            <span className="text-xs text-green-600">Entregado: {formatDate(pkg.collectedAt)}</span>
                                        )}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-bold border ${getStatusColor(pkg.status)}`}>
                                        {pkg.status === 'PENDING' ? 'En Recepción' : 'Entregado'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button className="text-slate-400 hover:text-blue-600 p-1">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                        </svg>
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredPackages.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                                    No se encontraron paquetes con el filtro seleccionado.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
