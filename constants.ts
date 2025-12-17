
import { Role, TicketStatus, UrgencyLevel, User, PropertyUnit, Ticket, FinancialRecord, Building, Interaction, Amenity, Booking, Package } from './types';

export const CURRENT_USER: User = {
  id: 'u1',
  name: 'Sofia Admin',
  role: Role.ADMIN,
  email: 'sofia.admin@proptech.com',
  avatar: 'https://picsum.photos/id/64/100/100',
};

export const MOCK_BUILDINGS: Building[] = [
  {
    id: 'b1',
    name: 'Torre Reforma',
    address: 'Paseo de la Reforma 483, CDMX',
    totalUnits: 50,
    documents: [
      { id: 'd1', name: 'Planos Estructurales v2', type: 'PLAN', url: '#' },
      { id: 'd2', name: 'Manual Elevadores Otis', type: 'MANUAL', url: '#' },
      { id: 'd3', name: 'Garantía Impermeabilización', type: 'WARRANTY', url: '#', expiryDate: '2025-12-01' }
    ],
    equipment: [
      { name: 'Sistema Hidroneumático', warrantyEnd: '2024-06-15', maintenanceSchedule: 'Mensual' },
      { name: 'Planta de Emergencia', warrantyEnd: '2026-01-20', maintenanceSchedule: 'Trimestral' }
    ],
    metrics: { occupancyRate: 92, delinquencyRate: 3.5, totalDebt: 12500, activeTickets: 5, maintenanceStatus: 'EXCELLENT', csat: 4.8 }
  },
  {
    id: 'b2',
    name: 'Residencial Polanco',
    address: 'Horacio 1520, Polanco, CDMX',
    totalUnits: 24,
    documents: [
      { id: 'd4', name: 'Diagrama Eléctrico General', type: 'PLAN', url: '#' }
    ],
    equipment: [
      { name: 'Caldera Central', warrantyEnd: '2024-08-10', maintenanceSchedule: 'Mensual' }
    ],
    metrics: { occupancyRate: 85, delinquencyRate: 8.0, totalDebt: 45000, activeTickets: 12, maintenanceStatus: 'FAIR', csat: 3.9 }
  }
];

export const MOCK_PROPERTIES: PropertyUnit[] = [
  { id: 'p1', buildingName: 'Torre Reforma', unitNumber: '101', ownerId: 'o1', indiviso: 0.85, surfaceM2: 120, balance: 0 },
  { id: 'p2', buildingName: 'Torre Reforma', unitNumber: '102', ownerId: 'o2', indiviso: 0.85, surfaceM2: 120, balance: 1500.50 },
  { id: 'p3', buildingName: 'Torre Reforma', unitNumber: 'PH-1', ownerId: 'o3', indiviso: 1.5, surfaceM2: 240, balance: 0 },
  { id: 'p4', buildingName: 'Residencial Polanco', unitNumber: '5B', ownerId: 'o4', indiviso: 0.6, surfaceM2: 85, balance: -200 },
];

export const MOCK_OWNERS: User[] = [
  { id: 'o1', name: 'Juan Pérez', role: Role.OWNER, avatar: 'https://i.pravatar.cc/150?u=o1', email: 'juan.perez@email.com', phone: '55-1234-5678' },
  { id: 'o2', name: 'Maria Gonzalez', role: Role.OWNER, avatar: 'https://i.pravatar.cc/150?u=o2', email: 'maria.g@email.com', phone: '55-8765-4321' },
  { id: 'o3', name: 'Corporativo Safe', role: Role.OWNER, avatar: 'https://i.pravatar.cc/150?u=o3', email: 'admin@safe.com', phone: '55-1111-2222' },
  { id: 'o4', name: 'Luis R.', role: Role.OWNER, avatar: 'https://i.pravatar.cc/150?u=o4', email: 'luis.r@email.com', phone: '55-3333-4444' },
];

export const MOCK_TICKETS: Ticket[] = [
  {
    id: 't1',
    title: 'Fuga de agua en cocina',
    description: 'El fregadero tiene una fuga constante en la tubería principal.',
    status: TicketStatus.IN_PROCESS,
    urgency: UrgencyLevel.HIGH,
    category: 'Plomería',
    unitId: 'p1',
    technicianId: 'tech1',
    createdAt: '2023-10-25T09:00:00Z',
    eta: '45 min',
    technicianLocation: { lat: 50, lng: 50 },
    csatRating: 0
  },
  {
    id: 't2',
    title: 'Falla en aire acondicionado',
    description: 'El sistema central no enfría.',
    status: TicketStatus.ASSIGNED,
    urgency: UrgencyLevel.MEDIUM,
    category: 'Climatización',
    unitId: 'p3',
    technicianId: 'tech2',
    createdAt: '2023-10-26T14:30:00Z',
    eta: '2 hrs'
  },
  {
    id: 't3',
    title: 'Luz parpadeante en pasillo',
    description: 'Riesgo eléctrico en área común.',
    status: TicketStatus.RESOLVED,
    urgency: UrgencyLevel.LOW,
    category: 'Eléctrico',
    unitId: 'p2',
    createdAt: '2023-10-20T08:15:00Z',
    resolvedAt: '2023-10-21T10:00:00Z',
    csatRating: 5
  },
  {
    id: 't4',
    title: 'Interfon no funciona',
    description: 'No hay audio en la recepción.',
    status: TicketStatus.CLOSED,
    urgency: UrgencyLevel.LOW,
    category: 'Seguridad',
    unitId: 'p1',
    createdAt: '2023-10-01T10:00:00Z',
    resolvedAt: '2023-10-02T12:00:00Z',
    csatRating: 4
  }
];

export const MOCK_FINANCIALS: FinancialRecord[] = [
  { id: 'f1', unitId: 'p1', type: 'INCOME', amount: 3500, description: 'Mantenimiento Octubre', date: '2023-10-01', status: 'PAID', cfdiUuid: 'abc-123' },
  { id: 'f2', unitId: 'p2', type: 'INCOME', amount: 3500, description: 'Mantenimiento Octubre', date: '2023-10-01', status: 'OVERDUE' },
  { id: 'f3', unitId: 'p2', type: 'PENALTY', amount: 150, description: 'Interés Moratorio (5%)', date: '2023-10-15', status: 'OVERDUE' },
  { id: 'f4', unitId: 'p3', type: 'INCOME', amount: 6200, description: 'Mantenimiento Octubre', date: '2023-10-01', status: 'PAID', cfdiUuid: 'def-456' },
  { id: 'f5', unitId: 'p1', type: 'INCOME', amount: 3500, description: 'Mantenimiento Septiembre', date: '2023-09-01', status: 'PAID', cfdiUuid: 'xyz-789' },
];

export const MOCK_INTERACTIONS: Interaction[] = [
  { id: 'i1', userId: 'o2', type: 'AI_CHAT', summary: 'Usuario preguntó por saldo pendiente y métodos de pago.', timestamp: '2023-10-27T10:30:00Z', sentiment: 'NEUTRAL' },
  { id: 'i2', userId: 'o2', type: 'WHATSAPP', summary: 'Recordatorio automático de pago enviado (Agente 4). Respuesta: "Pago mañana".', timestamp: '2023-10-28T09:00:00Z', sentiment: 'POSITIVE' },
  { id: 'i3', userId: 'o1', type: 'EMAIL', summary: 'Envío de CFDI mensual.', timestamp: '2023-10-02T08:00:00Z', sentiment: 'NEUTRAL' },
  { id: 'i4', userId: 'p1', type: 'AI_CHAT', summary: 'Reporte de falla de interfon. Agente 1 clasificó urgencia baja.', timestamp: '2023-10-01T09:55:00Z', sentiment: 'NEGATIVE' },
];

export const MOCK_AMENITIES: Amenity[] = [
  {
    id: 'a1',
    name: 'Salón de Eventos',
    capacity: 50,
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60',
    requiresDeposit: true,
    depositAmount: 2000,
    description: 'Espacio ideal para reuniones y celebraciones. Cuenta con cocina y baños.',
    openHours: '10:00 - 23:00'
  },
  {
    id: 'a2',
    name: 'Gimnasio',
    capacity: 15,
    image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60',
    requiresDeposit: false,
    description: 'Equipado con cardio y pesas. Uso exclusivo residentes.',
    openHours: '05:00 - 22:00'
  },
  {
    id: 'a3',
    name: 'Business Center',
    capacity: 8,
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60',
    requiresDeposit: false,
    description: 'Espacio de coworking con internet de alta velocidad.',
    openHours: '08:00 - 20:00'
  }
];

export const MOCK_BOOKINGS: Booking[] = [
  { id: 'b1', amenityId: 'a1', userId: 'o1', userName: 'Juan Pérez', date: '2023-10-28', startTime: '18:00', endTime: '22:00', status: 'CONFIRMED' },
  { id: 'b2', amenityId: 'a3', userId: 'o2', userName: 'Maria G.', date: '2023-10-28', startTime: '10:00', endTime: '12:00', status: 'PENDING' },
];

export const MOCK_PACKAGES: Package[] = [
  { id: 'pkg1', recipientUnitId: 'p1', recipientName: 'Juan Pérez', courier: 'DHL', trackingNumber: '1234567890', receptionDate: '2023-10-28T10:00:00Z', status: 'PENDING', notes: 'Dejar en recepción' },
  { id: 'pkg2', recipientUnitId: 'p2', recipientName: 'Maria Gonzalez', courier: 'Amazon', trackingNumber: 'AMZ12345', receptionDate: '2023-10-27T15:30:00Z', status: 'COLLECTED', collectedAt: '2023-10-27T18:00:00Z' },
  { id: 'pkg3', recipientUnitId: 'p3', recipientName: 'Corp Safe', courier: 'FedEx', receptionDate: '2023-10-28T11:15:00Z', status: 'PENDING' },
];

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard 360°', icon: '📊' },
  { id: 'users', label: 'Usuarios', icon: '👥' }, // New item for Admins
  { id: 'packages', label: 'Paquetería', icon: '📦' },
  { id: 'properties', label: 'Propiedades y CRM', icon: '🏢' },
  { id: 'maintenance', label: 'Mantenimiento', icon: '🛠️' },
  { id: 'finance', label: 'Finanzas', icon: '💰' },
  { id: 'amenities', label: 'Amenidades', icon: '🗓️' },
];

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  [Role.ADMIN]: ['dashboard', 'users', 'packages', 'properties', 'maintenance', 'finance', 'amenities'],
  [Role.OWNER]: ['dashboard', 'properties', 'finance', 'amenities', 'packages'],
  [Role.TENANT]: ['dashboard', 'amenities', 'packages'], // Limited access
  [Role.MANAGER]: ['dashboard', 'properties', 'maintenance', 'finance', 'amenities', 'packages'],
  [Role.SPECIALIST]: ['dashboard', 'maintenance'],
};
