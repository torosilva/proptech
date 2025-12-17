-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, -- Firebase UID
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Administrador', 'Propietario', 'Inquilino', 'Gerente', 'Especialista')),
    phone TEXT,
    avatar TEXT,
    force_password_reset BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- BUILDINGS TABLE
CREATE TABLE IF NOT EXISTS buildings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    total_units INTEGER DEFAULT 0,
    documents JSONB DEFAULT '[]', -- Stores array of {name, url, type}
    equipment JSONB DEFAULT '[]', -- Stores array of equipment details
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- UNITS TABLE
CREATE TABLE IF NOT EXISTS units (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    building_id UUID REFERENCES buildings(id) ON DELETE CASCADE,
    unit_number TEXT NOT NULL,
    owner_id TEXT REFERENCES users(id), -- Nullable if unsold
    tenant_id TEXT REFERENCES users(id), -- Nullable if empty
    indiviso NUMERIC(5, 4), -- Percentage ownership (e.g. 0.0150)
    surface_m2 NUMERIC(10, 2),
    balance NUMERIC(12, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TICKETS (Maintenance)
CREATE TABLE IF NOT EXISTS tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL CHECK (status IN ('Pendiente', 'Asignado', 'En Camino', 'En Proceso', 'Resuelto', 'Cerrado')),
    urgency TEXT NOT NULL CHECK (urgency IN ('Baja', 'Media', 'Alta', 'Crítica')),
    category TEXT,
    unit_id UUID REFERENCES units(id) ON DELETE SET NULL,
    reporter_id TEXT REFERENCES users(id),
    technician_id TEXT REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE
);

-- FINANCIAL RECORDS
CREATE TABLE IF NOT EXISTS financial_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('EXPENSE', 'INCOME', 'PENALTY')),
    amount NUMERIC(12, 2) NOT NULL,
    description TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL CHECK (status IN ('PAID', 'PENDING', 'OVERDUE')),
    cfdi_uuid TEXT
);

-- AMENITIES
CREATE TABLE IF NOT EXISTS amenities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    capacity INTEGER,
    image_url TEXT,
    requires_deposit BOOLEAN DEFAULT FALSE,
    deposit_amount NUMERIC(10, 2),
    open_hours TEXT, -- "06:00 - 22:00"
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- BOOKINGS
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    amenity_id UUID REFERENCES amenities(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('CONFIRMED', 'PENDING', 'CANCELLED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- PACKAGES
CREATE TABLE IF NOT EXISTS packages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
    recipient_name TEXT NOT NULL,
    courier TEXT,
    tracking_number TEXT,
    reception_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT CHECK (status IN ('PENDING', 'COLLECTED')),
    collected_at TIMESTAMP WITH TIME ZONE
);
