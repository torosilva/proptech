
export enum Role {
  ADMIN = 'Administrador',
  OWNER = 'Propietario',
  TENANT = 'Inquilino',
  MANAGER = 'Gerente', // Deprecated? Keeping for backward compat if needed, or remove.
  SPECIALIST = 'Especialista',
}

export enum TicketStatus {
  PENDING = 'Pendiente',
  ASSIGNED = 'Asignado',
  EN_ROUTE = 'En Camino',
  IN_PROCESS = 'En Proceso',
  RESOLVED = 'Resuelto',
  CLOSED = 'Cerrado',
}

export enum UrgencyLevel {
  LOW = 'Baja',
  MEDIUM = 'Media',
  HIGH = 'Alta',
  CRITICAL = 'Crítica',
}

export type UserRole = 'Administrador' | 'Propietario' | 'Inquilino' | 'Gerente' | 'Especialista' | 'SUPER_ADMIN' | 'ADMIN_BUILDING' | 'RESIDENT';

export interface User {
  id: string; // Firebase UID
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  // New fields for RBAC
  unitId?: string; // Links resident to a specific unit
  building_id?: string; // From API join
  building_name?: string; // From API join
  forcePasswordReset?: boolean;
}

export interface BuildingDocument {
  id: string;
  name: string;
  type: 'PLAN' | 'MANUAL' | 'WARRANTY' | 'OTHER';
  url: string;
  expiryDate?: string;
}

export interface Building {
  id: string;
  name: string;
  address: string;
  totalUnits: number;
  documents: BuildingDocument[];
  equipment: {
    name: string;
    warrantyEnd: string;
    maintenanceSchedule: string;
  }[];
  metrics?: {
    occupancyRate: number;
    delinquencyRate: number;
    totalDebt: number;
    activeTickets: number;
    maintenanceStatus: 'EXCELLENT' | 'FAIR' | 'CRITICAL';
    csat: number; // 0-5
    totalIncome: number;
    emergencyFund: number;
    roi: number; // Percentage
  };
}

export interface PropertyUnit {
  id: string;
  buildingName: string;
  unitNumber: string;
  ownerId: string;
  tenantId?: string;
  indiviso: number; // Percentage for prorateo
  surfaceM2: number;
  balance: number;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  urgency: UrgencyLevel;
  category: string;
  unitId: string;
  technicianId?: string;
  technicianLocation?: { lat: number; lng: number }; // Simulated coords
  createdAt: string;
  resolvedAt?: string;
  eta?: string; // Estimated time of arrival
  csatRating?: number; // 1-5 stars
}

export interface FinancialRecord {
  id: string;
  unitId: string;
  type: 'EXPENSE' | 'INCOME' | 'PENALTY';
  amount: number;
  description: string;
  date: string;
  status: 'PAID' | 'PENDING' | 'OVERDUE';
  cfdiUuid?: string;

  // Extended API fields
  building_name?: string;
  tenant_name?: string;
  user_role?: string;
  unit_number?: string;
}

export interface Interaction {
  id: string;
  userId: string; // Owner or Tenant ID
  type: 'AI_CHAT' | 'EMAIL' | 'CALL' | 'WHATSAPP';
  summary: string;
  timestamp: string;
  sentiment?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface Amenity {
  id: string;
  name: string;
  capacity: number;
  image: string;
  requiresDeposit: boolean;
  depositAmount?: number;
  description: string;
  openHours: string; // e.g., "06:00 - 22:00"
}

export interface Booking {
  id: string;
  amenityId: string;
  userId: string;
  userName: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: 'CONFIRMED' | 'PENDING' | 'CANCELLED';
}

export interface Package {
  id: string;
  recipientUnitId: string;
  recipientName: string;
  courier: string;
  trackingNumber?: string;
  receptionDate: string;
  status: 'PENDING' | 'COLLECTED';
  collectedAt?: string;
  notes?: string;
}
