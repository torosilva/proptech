import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { MOCK_TICKETS } from '../constants';
import { TicketStatus, UrgencyLevel, Ticket } from '../types';

export const MaintenanceView: React.FC = () => {
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Simulated Radar for Technician Tracking (Microservice 1.3 & 2.2 Visualization)
  useEffect(() => {
    if (!svgRef.current) return;

    const width = 300;
    const height = 200;
    const svg = d3.select(svgRef.current);
    
    svg.selectAll("*").remove(); // Clear previous

    // Background Map (Abstract)
    svg.append("rect").attr("width", width).attr("height", height).attr("fill", "#e2e8f0").attr("rx", 8);
    
    // Buildings
    const buildings = [{x: 50, y: 50}, {x: 200, y: 150}, {x: 250, y: 50}];
    svg.selectAll("circle.building")
       .data(buildings)
       .enter()
       .append("circle")
       .attr("cx", d => d.x)
       .attr("cy", d => d.y)
       .attr("r", 8)
       .attr("fill", "#475569");

    // Technicians (Moving dots)
    const techs = [
      { id: 't1', color: '#3b82f6' }, 
      { id: 't2', color: '#10b981' }
    ];

    const techGroups = svg.selectAll("g.tech")
        .data(techs)
        .enter()
        .append("g");

    techGroups.append("circle")
        .attr("r", 5)
        .attr("fill", d => d.color);

    techGroups.append("circle")
        .attr("r", 15)
        .attr("fill", d => d.color)
        .attr("opacity", 0.3)
        .attr("class", "pulse");

    function animate() {
       techGroups.transition()
         .duration(2000)
         .ease(d3.easeLinear)
         .attr("transform", (d, i) => {
             // Random movement simulation
             const t = Date.now() / 1000;
             const x = (Math.sin(t + i) * 80) + 150;
             const y = (Math.cos(t * 0.8 + i) * 50) + 100;
             return `translate(${x}, ${y})`;
         })
         .on("end", animate);
    }
    animate();

  }, []);

  const getStatusColor = (status: TicketStatus) => {
    switch(status) {
      case TicketStatus.PENDING: return 'bg-yellow-100 text-yellow-800';
      case TicketStatus.RESOLVED: return 'bg-green-100 text-green-800';
      case TicketStatus.IN_PROCESS: return 'bg-blue-100 text-blue-800';
      case TicketStatus.ASSIGNED: return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full animate-fade-in">
      {/* List View */}
      <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <h2 className="font-bold text-slate-800 dark:text-white">Tickets de Mantenimiento</h2>
          <button className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md transition-colors">
            + Nuevo Ticket
          </button>
        </div>
        
        <div className="overflow-y-auto flex-1 p-2">
          {MOCK_TICKETS.map(ticket => (
            <div 
              key={ticket.id}
              onClick={() => setSelectedTicket(ticket)}
              className={`p-4 mb-2 rounded-lg cursor-pointer border transition-all ${
                selectedTicket?.id === ticket.id 
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-700/50'
              }`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">{ticket.title}</h3>
                  <p className="text-sm text-slate-500">{ticket.category} • {ticket.unitId}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(ticket.status)}`}>
                  {ticket.status}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Creado: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                {ticket.urgency === UrgencyLevel.HIGH && (
                  <span className="text-red-500 font-bold flex items-center">
                    🔥 Alta Prioridad
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detail View & Radar */}
      <div className="w-full lg:w-96 flex flex-col gap-6">
        
        {/* Radar Map Card */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4">
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Radar de Técnicos (Tiempo Real)</h3>
          <div className="flex justify-center bg-slate-100 dark:bg-slate-900 rounded-lg overflow-hidden relative">
            <svg ref={svgRef} width="300" height="200" className="w-full"></svg>
            <div className="absolute bottom-2 right-2 bg-white/80 p-1 px-2 rounded text-[10px] text-slate-600">
              ● Tech Activo
            </div>
          </div>
        </div>

        {/* Ticket Details */}
        {selectedTicket ? (
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 flex-1">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">{selectedTicket.title}</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs uppercase text-slate-400 font-bold">Descripción</label>
                <p className="text-slate-600 dark:text-slate-300 text-sm mt-1">{selectedTicket.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="text-xs uppercase text-slate-400 font-bold">Asignado a</label>
                   <div className="flex items-center gap-2 mt-1">
                     <div className="w-6 h-6 rounded-full bg-slate-300"></div>
                     <span className="text-sm">{selectedTicket.technicianId || 'Sin asignar'}</span>
                   </div>
                </div>
                <div>
                   <label className="text-xs uppercase text-slate-400 font-bold">ETA (IA Predictivo)</label>
                   <p className="text-sm font-mono text-blue-600 mt-1">{selectedTicket.eta || '--:--'}</p>
                </div>
              </div>

              <div>
                <label className="text-xs uppercase text-slate-400 font-bold">Evidencia</label>
                <div className="grid grid-cols-3 gap-2 mt-2">
                   {[1,2,3].map(i => (
                     <div key={i} className="aspect-square bg-slate-100 dark:bg-slate-700 rounded-md border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-300">
                       IMG
                     </div>
                   ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
                 <button className="w-full bg-slate-900 text-white py-2 rounded-lg text-sm hover:bg-slate-800 transition-colors">
                    Actualizar Estado
                 </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-50 dark:bg-slate-800/50 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-center p-8 flex-1">
            <p className="text-slate-400 text-sm text-center">Selecciona un ticket para ver detalles y gestión del Agente 2.</p>
          </div>
        )}
      </div>
    </div>
  );
};