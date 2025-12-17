
import React, { useState } from 'react';
import { MOCK_AMENITIES, MOCK_BOOKINGS, MOCK_OWNERS } from '../constants';
import { Amenity, Booking } from '../types';

export const AmenitiesView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'EXPLORE' | 'HISTORY'>('EXPLORE');
  const [selectedAmenity, setSelectedAmenity] = useState<Amenity>(MOCK_AMENITIES[0]);
  const [currentDate, setCurrentDate] = useState('2023-10-28'); // Mock date matching mock data
  const [showBookingModal, setShowBookingModal] = useState(false);
  
  // Booking Form State
  const [bookUser, setBookUser] = useState(MOCK_OWNERS[0].id);
  const [bookStart, setBookStart] = useState('10:00');
  const [bookEnd, setBookEnd] = useState('12:00');

  // Filter bookings for the scheduler view
  const dayBookings = MOCK_BOOKINGS.filter(
    b => b.amenityId === selectedAmenity.id && b.date === currentDate
  );

  const hours = Array.from({ length: 15 }, (_, i) => i + 7); // 7 AM to 9 PM

  const isSlotBooked = (hour: number) => {
    return dayBookings.find(b => {
      const startH = parseInt(b.startTime.split(':')[0]);
      const endH = parseInt(b.endTime.split(':')[0]);
      return hour >= startH && hour < endH;
    });
  };

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Reserva solicitada para ${MOCK_OWNERS.find(o => o.id === bookUser)?.name}. ${selectedAmenity.requiresDeposit ? 'Se generará un cargo de depósito automáticamente (Microservicio Finance).' : ''}`);
    setShowBookingModal(false);
  };

  const getAmenityDetails = (id: string) => MOCK_AMENITIES.find(a => a.id === id);

  const renderHistory = () => (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col h-full animate-fade-in">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Historial de Reservas</h2>
            <p className="text-sm text-slate-500">Registro completo de actividades en áreas comunes.</p>
        </div>
        <div className="overflow-auto flex-1">
            <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700 dark:text-slate-300 sticky top-0">
                    <tr>
                        <th className="px-6 py-3">Amenidad</th>
                        <th className="px-6 py-3">Fecha y Hora</th>
                        <th className="px-6 py-3">Usuario (Residente)</th>
                        <th className="px-6 py-3">Estado</th>
                        <th className="px-6 py-3">Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    {MOCK_BOOKINGS.map((booking) => {
                        const amenity = getAmenityDetails(booking.amenityId);
                        return (
                            <tr key={booking.id} className="bg-white border-b dark:bg-slate-800 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded bg-slate-100 dark:bg-slate-700 overflow-hidden">
                                            {amenity && <img src={amenity.image} alt={amenity.name} className="w-full h-full object-cover"/>}
                                        </div>
                                        <div>
                                            <div className="font-bold text-slate-900 dark:text-white">{amenity?.name || 'Amenidad desconocida'}</div>
                                            {amenity?.requiresDeposit && <span className="text-[10px] text-orange-500 font-medium">Requiere Depósito</span>}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="font-medium text-slate-900 dark:text-white">{booking.date}</div>
                                    <div className="text-xs text-slate-500">{booking.startTime} - {booking.endTime}</div>
                                </td>
                                <td className="px-6 py-4">
                                    {booking.userName}
                                </td>
                                <td className="px-6 py-4">
                                    {booking.status === 'CONFIRMED' && (
                                        <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded dark:bg-green-900 dark:text-green-300">
                                            Confirmada
                                        </span>
                                    )}
                                    {booking.status === 'PENDING' && (
                                        <span className="bg-yellow-100 text-yellow-800 text-xs font-medium px-2.5 py-0.5 rounded dark:bg-yellow-900 dark:text-yellow-300">
                                            Pendiente
                                        </span>
                                    )}
                                    {booking.status === 'CANCELLED' && (
                                        <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded dark:bg-red-900 dark:text-red-300">
                                            Cancelada
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    <button className="text-red-600 hover:text-red-800 font-medium text-xs hover:underline">
                                        Cancelar
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                    {MOCK_BOOKINGS.length === 0 && (
                        <tr>
                            <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                                No hay reservas registradas.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    </div>
  );

  const renderExplore = () => (
    <div className="flex flex-col lg:flex-row gap-6 h-full animate-fade-in relative overflow-hidden">
      {/* 1. LIST VIEW (Sidebar) */}
      <div className="w-full lg:w-80 flex flex-col gap-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 h-full">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
          <h2 className="font-bold text-slate-800 dark:text-white">Amenidades</h2>
          <p className="text-xs text-slate-500">Espacios disponibles</p>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {MOCK_AMENITIES.map(amenity => (
            <button
              key={amenity.id}
              onClick={() => setSelectedAmenity(amenity)}
              className={`w-full flex items-center gap-3 p-2 rounded-lg transition-all text-left ${
                selectedAmenity.id === amenity.id 
                ? 'bg-blue-50 dark:bg-blue-900/30 ring-1 ring-blue-500 shadow-sm' 
                : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
              }`}
            >
              <img 
                src={amenity.image} 
                alt={amenity.name} 
                className="w-12 h-12 rounded-lg object-cover bg-slate-200"
              />
              <div className="flex-1 min-w-0">
                <h3 className={`text-sm font-bold truncate ${selectedAmenity.id === amenity.id ? 'text-blue-700 dark:text-blue-300' : 'text-slate-700 dark:text-slate-300'}`}>
                    {amenity.name}
                </h3>
                <div className="flex items-center gap-1 text-[10px] text-slate-500">
                    <span>👥 {amenity.capacity}</span>
                    <span>•</span>
                    <span>🕒 {amenity.openHours.split(' ')[0]}...</span>
                </div>
              </div>
            </button>
          ))}
        </div>
        <div className="p-3 border-t border-slate-200 dark:border-slate-700">
            <button className="w-full py-2 text-xs font-medium text-slate-500 border border-dashed border-slate-300 rounded hover:bg-slate-50 transition-colors">
                + Nueva Amenidad
            </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col gap-6 overflow-hidden h-full">
        
        {/* 2. DETAIL VIEW (Header Card) */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 flex flex-col md:flex-row gap-6 shrink-0">
            <div className="w-full md:w-48 h-32 shrink-0">
                 <img src={selectedAmenity.image} alt={selectedAmenity.name} className="w-full h-full object-cover rounded-lg shadow-sm" />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{selectedAmenity.name}</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{selectedAmenity.description}</p>
                    </div>
                    <button className="text-xs text-blue-600 hover:text-blue-700 font-medium px-3 py-1 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-100 dark:border-blue-900">
                        Editar Info
                    </button>
                </div>
                
                <div className="flex flex-wrap gap-3 mt-4">
                    <div className="bg-slate-50 dark:bg-slate-700/50 px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-600">
                        <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Capacidad</span>
                        <div className="flex items-center gap-1">
                            <span className="text-lg">👥</span>
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-200 text-sm">{selectedAmenity.capacity}</span>
                        </div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-700/50 px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-600">
                        <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Horario</span>
                        <div className="flex items-center gap-1">
                            <span className="text-lg">🕒</span>
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-200 text-sm">{selectedAmenity.openHours}</span>
                        </div>
                    </div>
                    {selectedAmenity.requiresDeposit && (
                        <div className="bg-orange-50 dark:bg-orange-900/10 px-3 py-2 rounded-lg border border-orange-100 dark:border-orange-900/30">
                            <span className="block text-[10px] text-orange-400 font-bold uppercase tracking-wider">Depósito</span>
                            <div className="flex items-center gap-1">
                                <span className="text-lg">💰</span>
                                <span className="font-mono font-bold text-orange-700 dark:text-orange-300 text-sm">${selectedAmenity.depositAmount}</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* 3. BOOKING INTERFACE (Scheduler) */}
        <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
            {/* Scheduler Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
                <div className="flex items-center gap-3">
                    <h3 className="font-bold text-slate-700 dark:text-slate-200">Disponibilidad</h3>
                    <div className="h-4 w-px bg-slate-300 dark:bg-slate-600"></div>
                    <input 
                        type="date" 
                        value={currentDate} 
                        onChange={(e) => setCurrentDate(e.target.value)}
                        className="bg-transparent border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs text-slate-600 dark:text-slate-300 focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                </div>
                <button 
                    onClick={() => setShowBookingModal(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center gap-2"
                >
                    <span>+</span> Nueva Reserva
                </button>
            </div>

            {/* Time Grid */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                <div className="space-y-1 pb-4">
                    {hours.map(hour => {
                    const booking = isSlotBooked(hour);
                    return (
                        <div key={hour} className="flex h-16 group">
                            {/* Time Label */}
                            <div className="w-16 flex-shrink-0 text-xs text-slate-400 text-right pr-4 pt-1 border-r border-slate-100 dark:border-slate-700 font-mono">
                                {hour}:00
                            </div>
                            {/* Slot */}
                            <div className="flex-1 relative pl-2">
                                <div className="absolute top-3 w-full border-t border-slate-50 dark:border-slate-800"></div>
                                {booking ? (
                                <div className={`absolute top-0 left-2 right-2 bottom-1 rounded-md p-2 text-xs border-l-4 shadow-sm z-10 opacity-90 transition-transform hover:scale-[1.01] cursor-pointer ${
                                    booking.status === 'CONFIRMED' 
                                    ? 'bg-blue-50 border-blue-500 text-blue-900 dark:bg-blue-900/40 dark:text-blue-100 dark:border-blue-400' 
                                    : 'bg-yellow-50 border-yellow-500 text-yellow-900 dark:bg-yellow-900/40 dark:text-yellow-100'
                                }`}>
                                    <div className="flex justify-between font-bold">
                                        <span>{booking.userName}</span>
                                        <span>{booking.status}</span>
                                    </div>
                                    <span className="block opacity-75 mt-1">{booking.startTime} - {booking.endTime}</span>
                                </div>
                                ) : (
                                <div 
                                    onClick={() => { setBookStart(`${hour}:00`); setBookEnd(`${hour+1}:00`); setShowBookingModal(true); }}
                                    className="h-full rounded-md hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-all cursor-pointer flex items-center justify-center opacity-0 group-hover:opacity-100 border border-dashed border-transparent hover:border-slate-200 dark:hover:border-slate-600"
                                >
                                    <span className="text-xs text-blue-500 font-medium">+ Reservar {hour}:00</span>
                                </div>
                                )}
                            </div>
                        </div>
                    );
                    })}
                </div>
            </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full animate-fade-in space-y-4">
      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-slate-200 dark:bg-slate-800 p-1 rounded-lg w-fit">
          <button 
             onClick={() => setActiveTab('EXPLORE')}
             className={`px-4 py-2 text-sm rounded-md font-medium transition-colors ${
               activeTab === 'EXPLORE' 
               ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' 
               : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
             }`}
          >
             🔍 Explorar y Reservar
          </button>
          <button 
             onClick={() => setActiveTab('HISTORY')}
             className={`px-4 py-2 text-sm rounded-md font-medium transition-colors ${
               activeTab === 'HISTORY' 
               ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' 
               : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
             }`}
          >
             🗓️ Historial de Reservas
          </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'EXPLORE' ? renderExplore() : renderHistory()}
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-fade-in-up border border-slate-200 dark:border-slate-700">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                 <span>🗓️</span> Reservar {selectedAmenity.name}
              </h3>
              <button onClick={() => setShowBookingModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">✕</button>
            </div>
            
            <form onSubmit={handleCreateBooking} className="p-6 space-y-5">
              {selectedAmenity.requiresDeposit && (
                <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3 flex items-start gap-3">
                  <span className="text-xl">💰</span>
                  <div>
                    <p className="text-xs font-bold text-orange-800 dark:text-orange-200">Depósito de Garantía Requerido</p>
                    <p className="text-xs text-orange-700 dark:text-orange-300 mt-1">
                      Se cargará <strong>${selectedAmenity.depositAmount}</strong> a la cuenta. Se liberará tras inspección post-evento.
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Residente / Titular</label>
                <select 
                  className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white"
                  value={bookUser}
                  onChange={(e) => setBookUser(e.target.value)}
                >
                  {MOCK_OWNERS.map(owner => (
                    <option key={owner.id} value={owner.id}>{owner.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Hora Inicio</label>
                  <input 
                    type="time" 
                    value={bookStart}
                    onChange={(e) => setBookStart(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-sm outline-none dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Hora Fin</label>
                  <input 
                    type="time" 
                    value={bookEnd}
                    onChange={(e) => setBookEnd(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-sm outline-none dark:text-white"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                    type="button"
                    onClick={() => setShowBookingModal(false)}
                    className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold py-2.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                >
                    Cancelar
                </button>
                <button 
                    type="submit" 
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all"
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
