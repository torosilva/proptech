import React from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { MOCK_FINANCIALS, MOCK_TICKETS } from '../constants';
import { TicketStatus } from '../types';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export const Dashboard: React.FC = () => {
  // Calc metrics
  const totalIncome = MOCK_FINANCIALS.filter(f => f.type === 'INCOME' && f.status === 'PAID').reduce((sum, f) => sum + f.amount, 0);
  const overdueAmount = MOCK_FINANCIALS.filter(f => f.status === 'OVERDUE').reduce((sum, f) => sum + f.amount, 0);
  const pendingTickets = MOCK_TICKETS.filter(t => t.status !== TicketStatus.CLOSED && t.status !== TicketStatus.RESOLVED).length;
  
  // KPI: Indice de Morosidad
  const totalReceivables = MOCK_FINANCIALS.filter(f => f.type === 'INCOME').reduce((sum, f) => sum + f.amount, 0);
  const delinquencyRate = totalReceivables > 0 ? ((overdueAmount / totalReceivables) * 100).toFixed(1) : 0;

  // KPI: CSAT (Customer Satisfaction Score)
  const ratedTickets = MOCK_TICKETS.filter(t => t.csatRating && t.csatRating > 0);
  const avgCsat = ratedTickets.length > 0 
    ? (ratedTickets.reduce((sum, t) => sum + (t.csatRating || 0), 0) / ratedTickets.length).toFixed(1) 
    : 'N/A';

  // KPI: TTR (Time to Resolution) - Mock Calculation
  // In a real app, diff resolvedAt - createdAt
  const avgTTR = "4.2 hrs";

  const ticketData = Object.values(TicketStatus).map(status => ({
    name: status,
    value: MOCK_TICKETS.filter(t => t.status === status).length
  })).filter(d => d.value > 0);

  const financialData = [
    { name: 'Ene', Ingresos: 4000, Gastos: 2400 },
    { name: 'Feb', Ingresos: 3000, Gastos: 1398 },
    { name: 'Mar', Ingresos: 2000, Gastos: 9800 }, // High expense event
    { name: 'Abr', Ingresos: 2780, Gastos: 3908 },
    { name: 'May', Ingresos: 1890, Gastos: 4800 },
    { name: 'Jun', Ingresos: 2390, Gastos: 3800 },
    { name: 'Jul', Ingresos: 3490, Gastos: 4300 },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI Cards */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Ingresos Totales (Mes)</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">${totalIncome.toLocaleString()}</p>
          <span className="text-xs text-green-500 font-medium">↑ 12% vs mes anterior</span>
        </div>
        
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Índice de Morosidad</p>
          <div className="flex items-baseline gap-2 mt-2">
             <p className="text-2xl font-bold text-red-500">{delinquencyRate}%</p>
             <span className="text-xs text-slate-400">(${overdueAmount.toLocaleString()})</span>
          </div>
          <span className="text-xs text-red-400 font-medium">Requiere atención (Agente 4)</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">TTR Promedio</p>
          <p className="text-2xl font-bold text-blue-600 mt-2">{avgTTR}</p>
          <span className="text-xs text-slate-500">Tiempo de resolución</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">CSAT (Satisfacción)</p>
          <p className="text-2xl font-bold text-yellow-500 mt-2 flex items-center gap-1">
             {avgCsat} <span className="text-lg">★</span>
          </p>
          <span className="text-xs text-slate-500">Basado en tickets cerrados</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Chart */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Balance Financiero</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" fontSize={12} tick={{fill: '#64748b'}} />
                <YAxis fontSize={12} tick={{fill: '#64748b'}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend />
                <Bar dataKey="Ingresos" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Gastos" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Maintenance Pie Chart */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Estado de Tickets</h3>
          <div className="h-64 flex justify-center">
             <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={ticketData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {ticketData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend layout="vertical" verticalAlign="middle" align="right" />
                </PieChart>
             </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};