import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { FinancialRecord, Building, User } from '../types';
import { generateReceipt } from '../utils/pdfGenerator';
import { sendMessageToGemini } from '../services/geminiService';

export const FinanceView: React.FC = () => {
    const [records, setRecords] = useState<FinancialRecord[]>([]);
    const [loading, setLoading] = useState(true);

    // Form Data needed for selection
    const [buildings, setBuildings] = useState<Building[]>([]);
    const [selectedBuildingId, setSelectedBuildingId] = useState('');
    const [units, setUnits] = useState<any[]>([]);

    // Modal States
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingRecord, setEditingRecord] = useState<FinancialRecord | null>(null);

    const [activeTab, setActiveTab] = useState<'SUMMARY' | 'INCOME' | 'EXPENSE'>('SUMMARY');
    const [selectedTypeFilter, setSelectedTypeFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');

    // New Fee State
    const [newFee, setNewFee] = useState({
        buildingId: '',
        unitId: '',
        type: 'INCOME' as 'INCOME' | 'EXPENSE',
        amount: 0,
        description: 'Mantenimiento Mensual',
        date: new Date().toISOString().split('T')[0],
        status: 'PENDING'
    });

    // Agent 4 State
    const [isAgentModalOpen, setIsAgentModalOpen] = useState(false);
    const [agentAnalysis, setAgentAnalysis] = useState('');
    const [agentLoading, setAgentLoading] = useState(false);
    const [selectedDebt, setSelectedDebt] = useState<FinancialRecord | null>(null);

    // Filter State
    const [selectedBuildingFilter, setSelectedBuildingFilter] = useState('ALL');
    const [selectedTenantFilter, setSelectedTenantFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    // Derived Unique Tenants for Search
    const uniqueTenants = Array.from(new Set(records.map(r => r.tenant_name).filter(Boolean))).sort();

    const fetchData = async () => {
        setLoading(true);
        try {
            const [finData, buildData] = await Promise.all([
                api.getFinancials(),
                api.getProperties()
            ]);
            setRecords(finData);
            setBuildings(buildData);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Handle Building Selection to populate Units
    useEffect(() => {
        if (newFee.buildingId) {
            const building = buildings.find(b => b.id === newFee.buildingId);
            if (building) {
                // @ts-ignore - units exists on the extended object from getProperties
                setUnits(building.units || []);
            }
        }
    }, [newFee.buildingId, buildings]);


    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.createFinancialRecord(newFee);
            await fetchData();
            setIsCreateModalOpen(false);
            setNewFee({ ...newFee, amount: 0, unitId: '' }); // Reset partial
            alert('Cuota registrada correctamente');
        } catch (e) {
            alert('Error al registrar cuota');
        }
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingRecord) return;
        try {
            await api.updateFinancialRecord(editingRecord.id, {
                status: editingRecord.status,
                amount: editingRecord.amount,
                description: editingRecord.description
            });
            await fetchData();
            setIsEditModalOpen(false);
            setEditingRecord(null);
        } catch (e) {
            alert('Error al actualizar registro');
        }
    };

    const handleAgentAnalysis = async (record: FinancialRecord) => {
        setSelectedDebt(record);
        setIsAgentModalOpen(true);
        setAgentLoading(true);
        setAgentAnalysis('');

        const prompt = `
         Actúa como el Agente Financiero (Agente 4).
         Analiza esta deuda:
         - Edificio: ${record.building_name}
         - Inquilino: ${record.tenant_name}
         - Monto: $${record.amount}
         - Concepto: ${record.description}
         - Fecha Vencimiento: ${record.date}
         - Estado: ${record.status}

         Dame una recomendación de cobranza, un análisis de riesgo y un guion sugerido para contactar al inquilino.
      `;

        try {
            const response = await sendMessageToGemini([], prompt);
            setAgentAnalysis(response || 'No se pudo generar el análisis.');
        } catch (e) {
            setAgentAnalysis('Error de conexión con el Agente.');
        } finally {
            setAgentLoading(false);
        }
    };

    // Derived Filtered Records
    const filteredRecords = records.filter(r => {
        const matchesBuilding = selectedBuildingFilter === 'ALL' || r.building_name === selectedBuildingFilter;
        const matchesTenant = selectedTenantFilter === '' || (r.tenant_name && r.tenant_name.toLowerCase().includes(selectedTenantFilter.toLowerCase()));

        // Filter by Tab (if not Summary, though Summary usually shows aggregates, we might want a list too?)
        // Let's make "Summary" show ALL, but Tabs filter standardly.
        // Actually, usually "Summary" is a dashboard, and "Income"/"Expense" are lists.
        // Let's make the list filter follow the activeTab if it's NOT Summary.

        let matchesType = true;
        if (activeTab === 'INCOME') matchesType = r.type === 'INCOME';
        if (activeTab === 'EXPENSE') matchesType = r.type === 'EXPENSE';

        return matchesBuilding && matchesTenant && matchesType;
    });

    // Summary Metrics Calculation
    const totalIncome = records
        .filter(r => r.type === 'INCOME' && r.status === 'PAID')
        .reduce((sum, r) => sum + r.amount, 0);

    const pendingIncome = records
        .filter(r => r.type === 'INCOME' && r.status !== 'PAID')
        .reduce((sum, r) => sum + r.amount, 0);

    const totalExpense = records
        .filter(r => r.type === 'EXPENSE' && r.status === 'PAID') // Assuming paid expenses are real expenses
        .reduce((sum, r) => sum + r.amount, 0);

    const balance = totalIncome - totalExpense;

    const paginatedRecords = filteredRecords.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    return (
        <div className="animate-fade-in space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Finanzas & Facturación</h2>
                    <p className="text-slate-500 text-sm">Conciliación bancaria y Gestión de Cuotas</p>
                </div>
                {/* TABS & METRICS */}
                <div className="flex flex-col gap-6">

                    {/* Summary Cards (Visible always or just on Summary tab? User asked for "Apartado", let's keep them visible as a header) */}
                    <div className="grid grid-cols-4 gap-4">
                        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                            <p className="text-xs text-slate-500 uppercase font-bold">Balance General</p>
                            <p className={`text-2xl font-bold ${balance >= 0 ? 'text-slate-800 dark:text-white' : 'text-red-500'}`}>${balance.toLocaleString()}</p>
                        </div>
                        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                            <p className="text-xs text-slate-500 uppercase font-bold">Ingresos Totales (Cobrado)</p>
                            <p className="text-2xl font-bold text-green-500">${totalIncome.toLocaleString()}</p>
                        </div>
                        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                            <p className="text-xs text-slate-500 uppercase font-bold">Por Cobrar</p>
                            <p className="text-2xl font-bold text-yellow-500">${pendingIncome.toLocaleString()}</p>
                        </div>
                        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                            <p className="text-xs text-slate-500 uppercase font-bold">Gastos Operativos</p>
                            <p className="text-2xl font-bold text-red-500">${totalExpense.toLocaleString()}</p>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-2">
                        <div className="flex gap-4">
                            <button
                                onClick={() => { setActiveTab('SUMMARY'); setCurrentPage(1); }}
                                className={`pb-2 text-sm font-bold transition-colors border-b-2 ${activeTab === 'SUMMARY' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                            >
                                Resumen Global
                            </button>
                            <button
                                onClick={() => { setActiveTab('INCOME'); setCurrentPage(1); }}
                                className={`pb-2 text-sm font-bold transition-colors border-b-2 ${activeTab === 'INCOME' ? 'border-green-600 text-green-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                            >
                                Ingresos
                            </button>
                            <button
                                onClick={() => { setActiveTab('EXPENSE'); setCurrentPage(1); }}
                                className={`pb-2 text-sm font-bold transition-colors border-b-2 ${activeTab === 'EXPENSE' ? 'border-red-600 text-red-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                            >
                                Gastos
                            </button>
                        </div>

                        <div className="flex gap-2">
                            {/* Building Filter */}
                            <div className="relative">
                                <select
                                    className="appearance-none bg-white border border-slate-300 text-slate-700 py-2 pl-3 pr-8 rounded-lg text-sm leading-tight focus:outline-none focus:bg-white focus:border-indigo-500"
                                    value={selectedBuildingFilter}
                                    onChange={(e) => { setSelectedBuildingFilter(e.target.value); setCurrentPage(1); }}
                                >
                                    <option value="ALL">Todos los Edificios</option>
                                    {buildings.map(b => (
                                        <option key={b.id} value={b.name}>{b.name}</option>
                                    ))}
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-700">
                                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" /></svg>
                                </div>
                            </div>

                            {/* Tenant Search (Datalist) */}
                            <div className="relative">
                                <input
                                    type="text"
                                    list="tenant-options"
                                    placeholder="Buscar..."
                                    className="bg-white border border-slate-300 text-slate-700 py-2 px-3 rounded-lg text-sm focus:outline-none focus:bg-white focus:border-indigo-500 w-48"
                                    value={selectedTenantFilter}
                                    onChange={(e) => { setSelectedTenantFilter(e.target.value); setCurrentPage(1); }}
                                />
                                <datalist id="tenant-options">
                                    {uniqueTenants.map(tenant => (
                                        <option key={tenant} value={tenant as string} />
                                    ))}
                                </datalist>
                            </div>

                            <button onClick={() => window.print()} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-700 hover:bg-slate-50">Exportar</button>
                            <button
                                onClick={() => setIsCreateModalOpen(true)}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-500/20"
                            >
                                + Nuevo Registro
                            </button>
                        </div>
                    </div>
                </div>

                {/* MAIN TABLE */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                            <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700 dark:text-slate-300">
                                <tr>
                                    <th className="px-6 py-3">Edificio</th>
                                    <th className="px-6 py-3">Unidad / Inquilino</th>
                                    <th className="px-6 py-3">Concepto</th>
                                    <th className="px-6 py-3">Fecha</th>
                                    <th className="px-6 py-3">Monto</th>
                                    <th className="px-6 py-3">Estado</th>
                                    <th className="px-6 py-3">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={7} className="text-center py-8">Cargando datos financieros...</td></tr>
                                ) : paginatedRecords.map((record) => (
                                    <tr key={record.id} className="bg-white border-b dark:bg-slate-800 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                        <td className="px-6 py-4 font-medium">{record.building_name || '-'}</td>
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-slate-800 dark:text-white">{record.unit_number}</div>
                                            <div className="text-xs">{record.tenant_name || 'Sin Asignar'}</div>
                                        </td>
                                        <td className="px-6 py-4">{record.description}</td>
                                        <td className="px-6 py-4">{new Date(record.date).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 font-mono font-medium text-slate-700 dark:text-slate-300">
                                            ${record.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${record.status === 'PAID' ? 'bg-green-100 text-green-700' :
                                                record.status === 'OVERDUE' ? 'bg-red-100 text-red-700' :
                                                    'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {record.status === 'PAID' ? 'PAGADO' : record.status === 'OVERDUE' ? 'VENCIDO' : 'PENDIENTE'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 flex gap-2">
                                            {/* Type Indicator */}
                                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase border ${record.type === 'EXPENSE' ? 'bg-red-50 text-red-500 border-red-100' : 'bg-green-50 text-green-500 border-green-100'}`}>
                                                {record.type === 'EXPENSE' ? 'Gasto' : 'Ingreso'}
                                            </span>
                                            <button
                                                onClick={() => { setEditingRecord(record); setIsEditModalOpen(true); }}
                                                className="text-blue-600 hover:text-blue-800 text-xs font-bold uppercase"
                                            >
                                                Editar
                                            </button>
                                            <button
                                                onClick={() => generateReceipt(record)}
                                                className="text-slate-500 hover:text-slate-700 text-xs font-bold uppercase"
                                            >
                                                Recibo
                                            </button>
                                            {record.status === 'OVERDUE' && record.type === 'INCOME' && (
                                                <button
                                                    onClick={() => handleAgentAnalysis(record)}
                                                    className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-[10px] font-bold border border-purple-200 hover:bg-purple-200"
                                                >
                                                    🤖 Agente 4
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {/* Pagination Controls */}
                    {!loading && (
                        <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-700 px-6 py-3 border-t border-slate-200 dark:border-slate-600">
                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                Mostrando {Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, filteredRecords.length)} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredRecords.length)} de {filteredRecords.length}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    disabled={currentPage === 1}
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    className="px-3 py-1 text-sm bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 rounded disabled:opacity-50"
                                >
                                    Anterior
                                </button>
                                <button
                                    disabled={currentPage * ITEMS_PER_PAGE >= filteredRecords.length}
                                    onClick={() => setCurrentPage(p => p + 1)}
                                    className="px-3 py-1 text-sm bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 rounded disabled:opacity-50"
                                >
                                    Siguiente
                                </button>
                            </div>
                        </div>
                    )}

                </div >

                {/* CREATE MODAL */}
                {
                    isCreateModalOpen && (
                        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
                            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-96 shadow-2xl">
                                <h3 className="font-bold text-lg mb-4 text-slate-800 dark:text-white">Nuevo Registro Financiero</h3>
                                <form onSubmit={handleCreate} className="space-y-4">
                                    <div>
                                        <label className="text-xs text-slate-500 block mb-1">Tipo de Movimiento</label>
                                        <div className="flex bg-slate-100 p-1 rounded-lg">
                                            <button
                                                type="button"
                                                onClick={() => setNewFee({ ...newFee, type: 'INCOME' })}
                                                className={`flex-1 py-1 text-sm rounded transition-all ${newFee.type === 'INCOME' ? 'bg-white shadow text-green-600 font-bold' : 'text-slate-500'}`}
                                            >
                                                Ingreso
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setNewFee({ ...newFee, type: 'EXPENSE' })}
                                                className={`flex-1 py-1 text-sm rounded transition-all ${newFee.type === 'EXPENSE' ? 'bg-white shadow text-red-600 font-bold' : 'text-slate-500'}`}
                                            >
                                                Gasto
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-xs text-slate-500 block mb-1">Edificio</label>
                                        <select
                                            className="w-full border p-2 rounded text-sm bg-slate-50"
                                            value={newFee.buildingId}
                                            onChange={e => setNewFee({ ...newFee, buildingId: e.target.value })}
                                            required
                                        >
                                            <option value="">Seleccionar Edificio...</option>
                                            {buildings.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                        </select>
                                    </div>
                            </div>
                            {newFee.type === 'INCOME' && (
                                <div>
                                    <label className="text-xs text-slate-500 block mb-1">Unidad</label>
                                    <select
                                        className="w-full border p-2 rounded text-sm bg-slate-50"
                                        value={newFee.unitId}
                                        onChange={e => setNewFee({ ...newFee, unitId: e.target.value })}
                                        required
                                        disabled={!newFee.buildingId}
                                    >
                                        <option value="">Seleccionar Unidad...</option>
                                        {units.map((u: any) => (
                                            <option key={u.id} value={u.id}>Unit {u.number} - {u.isOccupied ? 'Ocupada' : 'Vacante'}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <div>
                                <label className="text-xs text-slate-500 block mb-1">Concepto</label>
                                <input
                                    type="text"
                                    className="w-full border p-2 rounded text-sm"
                                    value={newFee.description}
                                    onChange={e => setNewFee({ ...newFee, description: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="text-xs text-slate-500 block mb-1">Monto ($)</label>
                                    <input
                                        type="number"
                                        className="w-full border p-2 rounded text-sm"
                                        value={newFee.amount}
                                        onChange={e => setNewFee({ ...newFee, amount: parseFloat(e.target.value) })}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-slate-500 block mb-1">Fecha</label>
                                    <input
                                        type="date"
                                        className="w-full border p-2 rounded text-sm"
                                        value={newFee.date}
                                        onChange={e => setNewFee({ ...newFee, date: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 mt-6">
                                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="px-4 py-2 text-slate-500 text-sm hover:bg-slate-100 rounded">Cancelar</button>
                                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700">Guardar</button>
                            </div>
                        </form>
                        </div>
        </div>
    )
}

{/* EDIT MODAL */ }
{
    isEditModalOpen && editingRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-96 shadow-2xl">
                <h3 className="font-bold text-lg mb-4 text-slate-800 dark:text-white">Editar Registro</h3>
                <form onSubmit={handleUpdate} className="space-y-4">
                    <div>
                        <label className="text-xs text-slate-500 block mb-1">Estado</label>
                        <select
                            className="w-full border p-2 rounded text-sm bg-slate-50"
                            value={editingRecord.status}
                            onChange={e => setEditingRecord({ ...editingRecord, status: e.target.value as any })}
                        >
                            <option value="PENDING">PENDIENTE</option>
                            <option value="PAID">PAGADO</option>
                            <option value="OVERDUE">VENCIDO</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-xs text-slate-500 block mb-1">Monto ($)</label>
                        <input
                            type="number"
                            className="w-full border p-2 rounded text-sm"
                            value={editingRecord.amount}
                            onChange={e => setEditingRecord({ ...editingRecord, amount: parseFloat(e.target.value) })}
                        />
                    </div>
                    <div>
                        <label className="text-xs text-slate-500 block mb-1">Concepto</label>
                        <input
                            type="text"
                            className="w-full border p-2 rounded text-sm"
                            value={editingRecord.description}
                            onChange={e => setEditingRecord({ ...editingRecord, description: e.target.value })}
                        />
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 text-slate-500 text-sm hover:bg-slate-100 rounded">Cancelar</button>
                        <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">Actualizar</button>
                    </div>
                </form>
            </div>
        </div>
    )
}

{/* AGENT 4 MODAL */ }
{
    isAgentModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 p-0 rounded-2xl w-[600px] shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-xl">🤖</div>
                        <div>
                            <h3 className="font-bold">Agente 4 (Finanzas)</h3>
                            <p className="text-xs text-indigo-200">Análisis de Cartera Vencida</p>
                        </div>
                    </div>
                    <button onClick={() => setIsAgentModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
                </div>

                <div className="p-6 h-[400px] overflow-y-auto bg-slate-50 dark:bg-slate-900/50">
                    {agentLoading ? (
                        <div className="flex flex-col items-center justify-center h-full gap-4">
                            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-slate-500 animate-pulse text-sm">Analizando historial de pagos y perfil de riesgo...</p>
                        </div>
                    ) : (
                        <div className="prose dark:prose-invert text-sm max-w-none">
                            <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 mb-4">
                                <h4 className="text-indigo-600 font-bold mb-2">Resumen del Caso</h4>
                                <p><strong>Deudor:</strong> {selectedDebt?.tenant_name}</p>
                                <p><strong>Monto:</strong> ${selectedDebt?.amount}</p>
                            </div>
                            <div className="whitespace-pre-wrap">{agentAnalysis}</div>
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex justify-end">
                    <button
                        onClick={() => setIsAgentModalOpen(false)}
                        className="px-4 py-2 bg-slate-900 text-white text-sm rounded-lg hover:bg-slate-800"
                    >
                        Cerrar Análisis
                    </button>
                </div>
            </div>
        </div>
    )
}

        </div >
    );
};