
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { MOCK_OWNERS, MOCK_TICKETS, MOCK_FINANCIALS, MOCK_INTERACTIONS } from '../constants';
import { Building, User, Interaction, TicketStatus } from '../types';
import { aiService } from '../services/aiService';

export const PropertiesView: React.FC = () => {
   const [buildings, setBuildings] = useState<Building[]>([]);
   const [loading, setLoading] = useState(true);

   // UI State
   const [activeTab, setActiveTab] = useState<'BUILDINGS' | 'CLIENTS'>('BUILDINGS');
   const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
   const [selectedClient, setSelectedClient] = useState<User | null>(null);

   // Form State
   const [isBuildingModalOpen, setIsBuildingModalOpen] = useState(false);
   const [newBuilding, setNewBuilding] = useState({ name: '', address: '', totalUnits: 1 });

   const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
   const [assetType, setAssetType] = useState<'DOCUMENT' | 'EQUIPMENT'>('DOCUMENT');
   const [newAsset, setNewAsset] = useState<any>({});

   // Simulation State
   const [simParams, setSimParams] = useState({ delinquencyIncrease: 0, criticalFailure: false });
   const [simResult, setSimResult] = useState<any>(null);
   const [simLoading, setSimLoading] = useState(false);
   const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);

   // Client Data State
   // Client Data State
   const [owners, setOwners] = useState<User[]>([]);
   const [financials, setFinancials] = useState<any[]>([]);
   const [details, setDetails] = useState<any>(null);
   const [clientFilterBuildingId, setClientFilterBuildingId] = useState<string>('ALL');

   // Data Fetching
   const fetchBuildings = async () => {
      try {
         const data = await api.getProperties();
         setBuildings(data);
      } catch (e) {
         console.error(e);
      } finally {
         setLoading(false);
      }
   };

   const fetchOwnersAndFinancials = async () => {
      try {
         const [allUsers, allFinancials] = await Promise.all([
            api.getUsers(),
            api.getFinancials()
         ]);
         const ownersList = allUsers.filter((u: User) => u.role === 'Propietario' || u.role === 'Inquilino');
         setOwners(ownersList);
         setFinancials(allFinancials);
      } catch (e) {
         console.error(e);
      }
   }

   useEffect(() => {
      fetchBuildings();
      fetchOwnersAndFinancials();
   }, []);

   const handleCreateBuilding = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
         await api.createBuilding(newBuilding);
         await fetchBuildings();
         setIsBuildingModalOpen(false);
         setNewBuilding({ name: '', address: '', totalUnits: 1 });
         alert("Edificio creado exitosamente");
      } catch (e) {
         alert("Error al crear edificio");
      }
   };

   const handleAddAsset = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedBuilding) return;

      try {
         let updatedDocs = selectedBuilding.documents || [];
         let updatedEq = selectedBuilding.equipment || [];

         if (assetType === 'DOCUMENT') {
            updatedDocs = [...updatedDocs, { ...newAsset, id: Date.now().toString() }];
         } else {
            updatedEq = [...updatedEq, newAsset];
         }

         await api.updateBuildingAssets(selectedBuilding.id, {
            documents: updatedDocs,
            equipment: updatedEq
         });

         await fetchBuildings();
         setIsAssetModalOpen(false);
         setNewAsset({});
      } catch (e: any) {
         console.error(e);
         alert(`Error al actualizar activos: ${e.message}`);
      }
   };

   const runSimulation = async () => {
      if (!selectedBuilding) return;
      setSimLoading(true);
      try {
         const result = await aiService.simulateScenario(selectedBuilding.id, simParams);
         setSimResult(result);
      } catch (e) {
         console.error(e);
      } finally {
         setSimLoading(false);
      }
   };

   // --- RENDER HELPERS ---

   const renderDigitalTwin = () => {
      if (selectedBuilding) {
         // --- DETAIL VIEW (The Digital Twin Dashboard) ---
         return (
            <div className="animate-fade-in pb-10 space-y-6">
               {/* 1. Header (Minimalist) */}
               <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-4">
                  <div className="flex items-center gap-4">
                     <button
                        onClick={() => setSelectedBuilding(null)}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Volver"
                     >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
                     </button>
                     <div>
                        <h2 className="text-xl font-semibold text-slate-800 dark:text-white flex items-center gap-3">
                           {selectedBuilding.name}
                           <span className="text-[10px] font-medium text-green-600 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded-full border border-green-100 dark:border-green-800">En Línea</span>
                        </h2>
                        <p className="text-xs text-slate-500">{selectedBuilding.address}</p>
                     </div>
                  </div>
                  <div className="flex gap-4 text-xs text-slate-500">
                     <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full"></span> Conectado</span>
                     <span className="flex items-center gap-1">Actualizado: hace 1 min</span>
                  </div>
               </div>

               {/* 2. Top Metrics Row (Global & Utilities) */}
               {selectedBuilding.metrics && (
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                     {/* Standard Metrics */}
                     <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between h-28">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Ingresos Totales</p>
                        <span className="text-lg font-semibold text-green-600 dark:text-green-400">
                           ${selectedBuilding.metrics.totalIncome?.toLocaleString('es-MX') || '0'}
                        </span>
                        <div className="w-full bg-slate-100 h-1 mt-1 rounded-full overflow-hidden"><div className="h-full bg-green-500" style={{ width: '100%' }}></div></div>
                     </div>

                     <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between h-28">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Bolsa Emergencia</p>
                        <span className="text-lg font-semibold text-blue-600 dark:text-blue-400">
                           ${selectedBuilding.metrics.emergencyFund?.toLocaleString('es-MX') || '0'}
                        </span>
                        <p className="text-[9px] text-slate-400">Fondo Reserva 10%</p>
                     </div>

                     <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between h-28">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">ROI Anual</p>
                        <span className="text-xl font-semibold text-purple-600 dark:text-purple-400">
                           {selectedBuilding.metrics.roi?.toFixed(1)}%
                        </span>
                     </div>

                     <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between h-28">
                        <div className="flex justify-between">
                           <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Ocupación</p>
                           <span className="text-xs font-bold">{selectedBuilding.metrics.occupancyRate}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden"><div className="h-full bg-slate-800" style={{ width: `${selectedBuilding.metrics.occupancyRate}%` }}></div></div>
                        <div className="flex items-center gap-1 mt-1">
                           <span className="text-yellow-400 text-xs">★★★★★</span>
                           <span className="text-[10px] text-slate-500">5.0 CSAT</span>
                        </div>
                     </div>

                     {/* NEW Utility Metrics */}
                     <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between h-28 relative overflow-hidden">
                        <div className="flex justify-between items-start z-10">
                           <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">CFE (Luz)</p>
                           <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse"></div>
                        </div>
                        <span className="text-lg font-bold text-slate-700 dark:text-white z-10">$12,450</span>
                        <p className="text-[9px] text-slate-400 z-10">Bimestral - En rango</p>
                        <div className="absolute right-[-10px] bottom-[-10px] text-6xl opacity-5">⚡</div>
                     </div>

                     <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between h-28 relative overflow-hidden">
                        <div className="flex justify-between items-start z-10">
                           <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Gas Natural</p>
                           <div className="w-2 h-2 rounded-full bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.6)]"></div>
                        </div>
                        <span className="text-lg font-bold text-slate-700 dark:text-white z-10">$8,320</span>
                        <p className="text-[9px] text-slate-400 z-10 font-bold text-yellow-600">⚠ Revisión Tubería</p>
                        <div className="absolute right-[-10px] bottom-[-10px] text-6xl opacity-5">🔥</div>
                     </div>
                  </div>
               )}

               {/* 3. Main Content Grid (Swapped: Sim Left, Visualizer Right) */}
               <div className="grid grid-cols-12 gap-6 h-[600px]">

                  {/* LEFT COLUMN: SIMULATOR & LISTS (Col-span-4) */}
                  <div className="col-span-12 lg:col-span-4 flex flex-col gap-4 h-full overflow-hidden">

                     {/* Simulator (Existing logic, compact) */}
                     <div className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-700 shadow-sm flex-shrink-0">
                        <div className="flex items-center justify-between mb-2">
                           <h3 className="text-xs font-bold text-slate-700 dark:text-white flex items-center gap-2">Simulador AI <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span></h3>
                           <button onClick={runSimulation} disabled={simLoading} className="text-[10px] bg-slate-900 text-white px-2 py-1 rounded hover:bg-slate-700 transition-colors uppercase font-bold tracking-wide">
                              {simLoading ? '...' : 'Ejecutar'}
                           </button>
                        </div>
                        <div className="space-y-3">
                           <div className="flex items-center justify-between">
                              <span className="text-[10px] text-slate-500">Morosidad +{simParams.delinquencyIncrease}%</span>
                              <input type="range" min="0" max="30" value={simParams.delinquencyIncrease} onChange={(e) => setSimParams({ ...simParams, delinquencyIncrease: parseInt(e.target.value) })} className="w-24 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                           </div>
                           <div className="flex items-center justify-between">
                              <span className="text-[10px] text-slate-500">Escenario Crítico</span>
                              <button onClick={() => setSimParams({ ...simParams, criticalFailure: !simParams.criticalFailure })} className={`w-6 h-3 rounded-full relative ${simParams.criticalFailure ? 'bg-red-500' : 'bg-slate-300'}`}><div className={`absolute top-0.5 left-0.5 w-2 h-2 bg-white rounded-full transition-transform ${simParams.criticalFailure ? 'translate-x-3' : ''}`}></div></button>
                           </div>
                        </div>
                        {simResult && (
                           <div className="mt-2 text-[10px] bg-slate-50 p-2 rounded border border-slate-100 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => setIsAnalysisModalOpen(true)}>
                              <div className="flex items-center gap-1 font-bold mb-1"><span className={`w-1.5 h-1.5 rounded-full ${simResult.impact.includes('CRISIS') ? 'bg-red-500' : 'bg-green-500'}`}></span> {simResult.impact} ↗</div>
                              <p className="line-clamp-2 text-slate-500">{simResult.analysis}</p>
                           </div>
                        )}
                     </div>

                     {/* Top 5 Morosos List */}
                     <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col flex-1 min-h-0">
                        <div className="p-3 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                           <h4 className="text-xs font-bold text-slate-700 dark:text-white uppercase">Top 5 Riesgo Morosidad</h4>
                        </div>
                        <div className="overflow-y-auto p-2 space-y-2">
                           {financials
                              .filter(f => f.status === 'OVERDUE' && (!selectedBuilding || f.building_name === selectedBuilding.name))
                              .sort((a, b) => b.amount - a.amount)
                              .slice(0, 5)
                              .map((record, i) => (
                                 <div key={record.id} className="flex items-center justify-between p-2 bg-red-50/50 dark:bg-red-900/10 rounded border border-red-100 dark:border-red-900/30">
                                    <div className="flex items-center gap-2">
                                       <div className="text-[10px] font-bold text-red-400 w-4 text-center">{i + 1}</div>
                                       <div>
                                          <p className="text-xs font-bold text-slate-700 dark:text-white">{record.tenant_name}</p>
                                          <p className="text-[10px] text-slate-500">{record.unit_number || 'Unit ?'}</p>
                                       </div>
                                    </div>
                                    <span className="text-xs font-mono font-bold text-red-600">${record.amount.toLocaleString()}</span>
                                 </div>
                              ))}
                           {financials.filter(f => f.status === 'OVERDUE').length === 0 && <p className="text-center text-[10px] text-slate-400 py-4">Sin cartera vencida</p>}
                        </div>
                     </div>

                     {/* Monthly Notices List */}
                     <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col h-1/3">
                        <div className="p-3 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                           <h4 className="text-xs font-bold text-slate-700 dark:text-white uppercase">Avisos del Mes</h4>
                        </div>
                        <div className="overflow-y-auto p-2 space-y-1.5">
                           {[
                              { id: 1, text: 'Mantenimiento Elevadores', date: '21 Dic', type: 'MANT' },
                              { id: 2, text: 'Fumigación General', date: '24 Dic', type: 'SERV' },
                              { id: 3, text: 'Renovación Póliza Seguro', date: '05 Ene', type: 'ADMIN' },
                           ].map(notice => (
                              <div key={notice.id} className="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded cursor-pointer transition-colors">
                                 <div className={`w-1 h-8 rounded-full ${notice.type === 'MANT' ? 'bg-orange-400' : notice.type === 'SERV' ? 'bg-blue-400' : 'bg-purple-400'}`}></div>
                                 <div className="flex-1">
                                    <p className="text-xs font-medium text-slate-700 dark:text-slate-200">{notice.text}</p>
                                    <p className="text-[9px] text-slate-400">{notice.date}</p>
                                 </div>
                              </div>
                           ))}
                        </div>
                     </div>

                  </div>

                  {/* RIGHT COLUMN: VISUALIZER (Col-span-8) */}
                  <div className="col-span-12 lg:col-span-8 h-full flex flex-col">
                     <div className="flex-1 bg-slate-900 rounded-xl relative overflow-hidden group shadow-lg border border-slate-200 dark:border-slate-700">
                        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80')] bg-cover opacity-60 group-hover:opacity-70 transition-opacity"></div>

                        {/* Visualizer Overlay (With Z-Index) */}
                        <div className="absolute top-6 left-6 z-20">
                           <h3 className="text-white text-2xl font-bold tracking-tight drop-shadow-md">{selectedBuilding.name}</h3>
                           <p className="text-white/80 text-sm font-light drop-shadow">Vista de Gemelo Digital</p>
                        </div>

                        {/* INTERACTIVE HOTSPOTS & HUD */}
                        <div className="absolute inset-0 z-10 pointer-events-none">
                           {/* Hotspot 1: Roof / Tank */}
                           <div className="absolute top-[20%] left-[50%] group pointer-events-auto">
                              <div className="w-4 h-4 bg-blue-500 rounded-full animate-ping absolute opacity-75"></div>
                              <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-lg cursor-pointer transform group-hover:scale-125 transition-transform flex items-center justify-center relative">
                                 <span className="text-[8px] text-white font-bold">💧</span>
                              </div>
                              <div className="absolute left-6 top-0 bg-black/80 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm w-32 border border-blue-500/30">
                                 <p className="text-[10px] uppercase text-blue-300 font-bold">Nivel Agua</p>
                                 <p className="text-sm font-mono">85% <span className="text-[10px] text-gray-400">/ 10k L</span></p>
                              </div>
                           </div>

                           {/* Hotspot 2: Lobby / Access */}
                           <div className="absolute bottom-[20%] left-[30%] group pointer-events-auto">
                              <div className="w-4 h-4 bg-green-500 rounded-full animate-pulse absolute opacity-75"></div>
                              <div className="w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-lg cursor-pointer transform group-hover:scale-125 transition-transform relative"></div>
                              <div className="absolute left-6 top-[-20px] bg-black/80 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm w-36 border border-green-500/30">
                                 <p className="text-[10px] uppercase text-green-300 font-bold">Control Acceso</p>
                                 <div className="flex items-center gap-2 mt-1">
                                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                    <p className="text-xs">Lobby Seguro</p>
                                 </div>
                                 <p className="text-[10px] text-gray-400 mt-1">Aforo actual: 12</p>
                              </div>
                           </div>

                           {/* Hotspot 3: Unit Alert */}
                           <div className="absolute top-[40%] right-[30%] group pointer-events-auto">
                              <div className="w-4 h-4 bg-red-500 rounded-full animate-ping absolute opacity-100"></div>
                              <div className="w-4 h-4 bg-red-600 rounded-full border-2 border-white shadow-lg cursor-pointer transform group-hover:scale-125 transition-transform relative"></div>
                              <div className="absolute right-6 top-0 bg-red-900/90 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm w-40 border border-red-500">
                                 <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs">⚠️</span>
                                    <p className="text-[10px] uppercase text-red-100 font-bold">Alerta Unidad 402</p>
                                 </div>
                                 <p className="text-xs font-bold">Consumo Atípico</p>
                                 <p className="text-[10px] text-red-200">+40% vs promedio</p>
                              </div>
                           </div>
                        </div>

                        {/* Systems Status HUD */}
                        <div className="absolute top-6 right-6 z-20 bg-black/40 backdrop-blur-md p-3 rounded-xl border border-white/10 text-white w-48 shadow-2xl">
                           <h4 className="text-[10px] uppercase font-bold text-gray-400 mb-2 border-b border-white/10 pb-1">Sistemas Críticos</h4>
                           <div className="space-y-2">
                              <div className="flex justify-between items-center text-xs">
                                 <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_5px_lime]"></span> Elevadores</span>
                                 <span className="font-mono text-green-400">ONLINE</span>
                              </div>
                              <div className="flex justify-between items-center text-xs">
                                 <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_5px_lime]"></span> CCTV (4)</span>
                                 <span className="font-mono text-green-400">REC</span>
                              </div>
                              <div className="flex justify-between items-center text-xs">
                                 <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_5px_lime]"></span> Incendio</span>
                                 <span className="font-mono text-green-400">ARMED</span>
                              </div>
                              <div className="flex justify-between items-center text-xs">
                                 <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-blue-500 rounded-full shadow-[0_0_5px_cyan]"></span> Cisterna</span>
                                 <span className="font-mono text-blue-400">85%</span>
                              </div>
                           </div>
                        </div>

                        <div className="absolute bottom-6 right-6 flex gap-3">
                           <button className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white px-4 py-2 rounded-lg text-xs font-medium transition-all border border-white/10">Rotar Vista</button>
                           <button className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-xs font-medium shadow-lg shadow-blue-600/30 transition-all">Explorar Plantas</button>
                        </div>

                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                           <div className="text-center transform transition-transform group-hover:scale-105 duration-700">
                              <div className="w-20 h-20 mx-auto bg-blue-500/20 backdrop-blur-md rounded-full flex items-center justify-center border border-blue-400/30 mb-4 animate-pulse">
                                 <span className="text-4xl">🏢</span>
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>

               </div>
            </div>
         );
      }

      // --- LIST VIEW (Portfolio) ---
      return (
         <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
               <div>
                  <h3 className="font-bold text-lg text-slate-700 dark:text-slate-300">Portafolio Inmobiliario</h3>
                  <p className="text-xs text-slate-500">Selecciona un edificio para acceder a su Gemelo Digital</p>
               </div>
               <button
                  onClick={() => setIsBuildingModalOpen(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all"
               >
                  + Nuevo Edificio
               </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {loading ? <p className="text-slate-500 p-4">Cargando portafolio...</p> : buildings.map(b => (
                  <div
                     key={b.id}
                     onClick={() => { setSelectedBuilding(b); setSimResult(null); }}
                     className="group bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 cursor-pointer hover:shadow-md hover:border-blue-400 transition-all overflow-hidden"
                  >
                     <div className="h-32 bg-slate-200 dark:bg-slate-700 relative">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-4">
                           <h4 className="font-bold text-white text-lg">{b.name}</h4>
                        </div>
                     </div>
                     <div className="p-4 space-y-4">
                        <div className="flex items-center gap-2 text-slate-500 text-xs">
                           <span>📍</span>
                           <p>{b.address}</p>
                        </div>

                        {/* Mini Metrics */}
                        {b.metrics && (
                           <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                              <div className="text-center">
                                 <p className="text-[10px] text-slate-400">Salud</p>
                                 <div className={`w-2 h-2 rounded-full mx-auto mt-1 ${b.metrics.maintenanceStatus === 'EXCELLENT' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                              </div>
                              <div className="text-center">
                                 <p className="text-[10px] text-slate-400">$</p>
                                 <div className={`w-2 h-2 rounded-full mx-auto mt-1 ${b.metrics.delinquencyRate < 5 ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                              </div>
                              <div className="text-center">
                                 <p className="text-[10px] text-slate-400">Ocup.</p>
                                 <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{b.metrics.occupancyRate}%</span>
                              </div>
                           </div>
                        )}
                     </div>
                  </div>
               ))}
            </div>
         </div>
      );
   }

   const handleSelectClient = async (user: User) => {
      setSelectedClient(user);
      setDetails(null); // Reset while loading
      try {
         const data = await api.getClient360(user.id);
         setDetails(data);
      } catch (e) {
         console.error(e);
      }
   };

   const clientFinancials = details?.financials || [];
   const clientTickets = details?.tickets || [];
   const clientInteractions = details?.interactions || [];

   const renderClient360 = () => (
      <div className="animate-fade-in flex h-full gap-6">
         {/* LEFT COLUMN: CLIENT LIST */}
         <div className="w-1/3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 space-y-3">
               <div>
                  <h3 className="font-bold text-slate-700 dark:text-slate-300">Clientes Directos</h3>
                  <p className="text-xs text-slate-500">{owners.length} registrados</p>
               </div>
               {/* Building Filter */}
               <select
                  value={clientFilterBuildingId}
                  onChange={(e) => setClientFilterBuildingId(e.target.value)}
                  className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
               >
                  <option value="ALL">🏢 Todos los Edificios</option>
                  {buildings.map(b => (
                     <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
               </select>
            </div>
            <div className="flex-1 overflow-y-auto">
               {owners
                  .filter(client => clientFilterBuildingId === 'ALL' || client.building_id === clientFilterBuildingId)
                  .map(client => (
                     <div
                        key={client.id}
                        onClick={() => handleSelectClient(client)}
                        className={`p-4 border-b border-slate-100 dark:border-slate-700 cursor-pointer transition-colors flex items-center gap-3 ${selectedClient?.id === client.id ? 'bg-blue-50 dark:bg-slate-700' : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                     >
                        <img src={client.avatar || `https://ui-avatars.com/api/?name=${client.name}`} alt={client.name} className="w-10 h-10 rounded-full bg-slate-200" />
                        <div>
                           <h4 className="font-bold text-slate-800 dark:text-white text-sm">{client.name}</h4>
                           <p className="text-xs text-slate-500">{client.role}</p>
                        </div>
                     </div>
                  ))}
            </div>
         </div>

         {/* RIGHT COLUMN: CLIENT DETAILS */}
         <div className="flex-1 space-y-6 overflow-y-auto pr-2 pb-10">
            {selectedClient ? (
               <>
                  {/* CLIENT HEADER */}
                  <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 flex justify-between items-start animate-fade-in">
                     <div className="flex items-center gap-4">
                        <img src={selectedClient.avatar || `https://ui-avatars.com/api/?name=${selectedClient.name}`} alt={selectedClient.name} className="w-16 h-16 rounded-full border-2 border-blue-500" />
                        <div>
                           <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{selectedClient.name}</h2>
                           <div className="flex gap-2 mt-1">
                              <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full font-bold">{selectedClient.role}</span>
                              <span className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full">{selectedClient.email}</span>
                           </div>
                           <p className="text-xs text-slate-500 mt-2">Unidades: {details?.units?.map((u: any) => `${u.building_name} ${u.unit_number}`).join(', ') || 'Ninguna'}</p>
                        </div>
                     </div>
                     <div className="text-right">
                        <div className="text-3xl font-bold text-slate-800 dark:text-white">CSAT 4.8</div>
                        <div className="flex text-yellow-400 text-sm justify-end">★★★★★</div>
                        <p className="text-xs text-slate-400 mt-1">Satisfacción General</p>
                     </div>
                  </div>

                  {/* METRICS GRID */}
                  <div className="grid grid-cols-3 gap-6 animate-fade-in">
                     {/* FINANCIALS */}
                     <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5 overflow-hidden flex flex-col">
                        <h4 className="text-xs font-bold uppercase text-slate-400 mb-4">Estado Financiero</h4>

                        {/* Summary */}
                        <div className="text-center mb-4">
                           <span className={`text-3xl font-bold ${clientFinancials.some((f: any) => f.status === 'OVERDUE') ? 'text-red-500' : 'text-green-500'}`}>
                              {clientFinancials.some((f: any) => f.status === 'OVERDUE') ? 'Moroso' : 'Al Día'}
                           </span>
                           <p className="text-xs text-slate-400 mt-1">
                              {clientFinancials.filter((f: any) => f.status === 'OVERDUE').length} Pagos Vencidos
                           </p>
                        </div>

                        {/* Fee List */}
                        <div className="flex-1 overflow-y-auto space-y-2 max-h-48 pr-1 border-t border-slate-100 dark:border-slate-700 pt-2">
                           {clientFinancials.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((record: any) => (
                              <div key={record.id} className="flex justify-between items-center text-xs p-2 bg-slate-50 dark:bg-slate-700/30 rounded">
                                 <div>
                                    <p className="font-medium text-slate-700 dark:text-slate-200">{record.description}</p>
                                    <p className="text-slate-400">{new Date(record.date).toLocaleDateString()}</p>
                                 </div>
                                 <div className="text-right">
                                    <p className="font-bold text-slate-700 dark:text-slate-200">${record.amount.toLocaleString()}</p>
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${record.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                       {record.status === 'PAID' ? 'PAGADO' : 'PENDIENTE'}
                                    </span>
                                 </div>
                              </div>
                           ))}
                           {clientFinancials.length === 0 && <p className="text-center text-xs text-slate-400">Sin registros</p>}
                        </div>
                     </div>

                     {/* TICKETS */}
                     <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
                        <h4 className="text-xs font-bold uppercase text-slate-400 mb-4">Tickets Activos</h4>
                        <div className="text-center">
                           <span className="text-3xl font-bold text-blue-500">
                              {clientTickets.filter((t: any) => t.status !== 'Cerrado' && t.status !== 'Resuelto').length}
                           </span>
                           <p className="text-xs text-slate-400 mt-2">Solicitudes en Proceso</p>
                        </div>
                     </div>

                     {/* INTERACTIONS */}
                     <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
                        <h4 className="text-xs font-bold uppercase text-slate-400 mb-4">Última Interacción</h4>
                        <div className="text-center">
                           <span className="text-3xl">🤖</span>
                           <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                              {clientInteractions[0]?.summary || "Sin interacciones recientes."}
                           </p>
                        </div>
                     </div>
                  </div>

                  {/* RECENT ACTIVITY TIMELINE */}
                  <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 animate-fade-in">
                     <h4 className="text-sm font-bold text-slate-700 dark:text-white mb-4">Historial de Interacciones</h4>
                     <div className="space-y-4">
                        {clientInteractions.map((interaction: any) => (
                           <div key={interaction.id} className="flex gap-3">
                              <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${interaction.sentiment === 'POSITIVE' ? 'bg-green-500' : interaction.sentiment === 'NEGATIVE' ? 'bg-red-500' : 'bg-slate-400'}`}></div>
                              <div>
                                 <p className="text-xs text-slate-400 mb-1">{new Date(interaction.timestamp).toLocaleString()}</p>
                                 <p className="text-sm text-slate-700 dark:text-slate-300">{interaction.summary}</p>
                                 <span className="text-[10px] bg-slate-100 dark:bg-slate-700 px-2 rounded text-slate-500 uppercase mt-1 inline-block">{interaction.type}</span>
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
               </>
            ) : (
               <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-50">
                  <span className="text-6xl mb-4">👥</span>
                  <p>Selecciona un cliente para ver su perfil 360°</p>
               </div>
            )}
         </div>
      </div>
   );

   return (
      <div className="flex flex-col h-full animate-fade-in space-y-4">
         {/* Tab Navigation */}
         <div className="flex space-x-1 bg-slate-200 dark:bg-slate-800 p-1 rounded-lg w-fit">
            <button
               onClick={() => setActiveTab('BUILDINGS')}
               className={`px-4 py-2 text-sm rounded-md font-medium transition-colors ${activeTab === 'BUILDINGS'
                  ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
            >
               🏢 Edificios (Digital Twin)
            </button>
            <button
               onClick={() => setActiveTab('CLIENTS')}
               className={`px-4 py-2 text-sm rounded-md font-medium transition-colors ${activeTab === 'CLIENTS'
                  ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
            >
               👥 Clientes (Vista 360°)
            </button>
         </div>

         {/* Content Area */}
         <div className="flex-1 overflow-hidden">
            {activeTab === 'BUILDINGS' ? renderDigitalTwin() : renderClient360()}
         </div>

         {/* Modals placed at root level */}
         {isBuildingModalOpen && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
               <div className="bg-white p-6 rounded-lg w-96">
                  <h3 className="font-bold mb-4">Nuevo Edificio</h3>
                  <form onSubmit={handleCreateBuilding} className="space-y-3">
                     <input placeholder="Nombre" className="w-full border p-2 rounded" value={newBuilding.name} onChange={e => setNewBuilding({ ...newBuilding, name: e.target.value })} required />
                     <input placeholder="Dirección" className="w-full border p-2 rounded" value={newBuilding.address} onChange={e => setNewBuilding({ ...newBuilding, address: e.target.value })} required />
                     <input type="number" placeholder="Total Unidades" className="w-full border p-2 rounded" value={newBuilding.totalUnits} onChange={e => setNewBuilding({ ...newBuilding, totalUnits: parseInt(e.target.value) })} required />
                     <div className="flex justify-end gap-2 mt-4">
                        <button type="button" onClick={() => setIsBuildingModalOpen(false)} className="text-slate-500">Cancelar</button>
                        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">Crear</button>
                     </div>
                  </form>
               </div>
            </div>
         )}

         {isAssetModalOpen && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
               <div className="bg-white p-6 rounded-lg w-96">
                  <h3 className="font-bold mb-4">{assetType === 'DOCUMENT' ? 'Cargar Documento' : 'Registrar Equipo'}</h3>
                  <form onSubmit={handleAddAsset} className="space-y-3">
                     <input placeholder="Nombre" className="w-full border p-2 rounded" value={newAsset.name} onChange={e => setNewAsset({ ...newAsset, name: e.target.value })} required />

                     {assetType === 'DOCUMENT' ? (
                        <>
                           <select className="w-full border p-2 rounded" value={newAsset.type} onChange={e => setNewAsset({ ...newAsset, type: e.target.value })}>
                              <option value="PLAN">Plano</option>
                              <option value="MANUAL">Manual</option>
                              <option value="WARRANTY">Garantía</option>
                           </select>
                           <input placeholder="URL (PDF)" className="w-full border p-2 rounded" value={newAsset.url} onChange={e => setNewAsset({ ...newAsset, url: e.target.value })} required />
                        </>
                     ) : (
                        <>
                           <input type="date" placeholder="Fin Garantía" className="w-full border p-2 rounded" value={newAsset.warrantyEnd} onChange={e => setNewAsset({ ...newAsset, warrantyEnd: e.target.value })} />
                           <input placeholder="Cronograma Mant. (Ej: Mensual)" className="w-full border p-2 rounded" value={newAsset.maintenanceSchedule} onChange={e => setNewAsset({ ...newAsset, maintenanceSchedule: e.target.value })} />
                        </>
                     )}

                     <div className="flex justify-end gap-2 mt-4">
                        <button type="button" onClick={() => setIsAssetModalOpen(false)} className="text-slate-500">Cancelar</button>
                        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">Guardar</button>
                     </div>
                  </form>
               </div>
            </div>
         )}

         {/* Analysis Detail Modal */}
         {isAnalysisModalOpen && simResult && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in backdrop-blur-sm">
               <div className="bg-white dark:bg-slate-900 p-0 rounded-xl w-[600px] shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700 max-h-[80vh] flex flex-col">
                  <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
                     <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                        <span className="text-xl">🔮</span> Análisis Detallado
                     </h3>
                     <button onClick={() => setIsAnalysisModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">✕</button>
                  </div>
                  <div className="p-6 overflow-y-auto">
                     <div className={`mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${simResult.impact.includes('CRISIS') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        <span className={`w-2 h-2 rounded-full ${simResult.impact.includes('CRISIS') ? 'bg-red-500' : 'bg-green-500'}`}></span>
                        {simResult.impact}
                     </div>
                     <div className="prose dark:prose-invert text-sm max-w-none">
                        <p className="whitespace-pre-wrap leading-relaxed font-mono bg-slate-50 dark:bg-slate-950 p-4 rounded-lg border border-slate-200 dark:border-slate-800">
                           {simResult.analysis}
                        </p>
                     </div>
                  </div>
                  <div className="p-4 border-t border-slate-100 dark:border-slate-700 flex justify-end">
                     <button onClick={() => setIsAnalysisModalOpen(false)} className="px-4 py-2 bg-slate-900 text-white text-sm rounded-lg hover:bg-slate-800">Cerrar</button>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
};