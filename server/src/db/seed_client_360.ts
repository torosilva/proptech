
import dotenv from 'dotenv';
import { Pool } from 'pg';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), 'server', '.env') });

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

// --- MOCK DATA MAPPING ---
// We map primitive IDs to UUIDs for the DB
const UUIDS: any = {
    b1: '11111111-1111-4111-8111-111111111111',
    b2: '22222222-2222-4222-8222-222222222222',
    p1: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    p2: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    p3: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    p4: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
};

const USERS = [
    { id: 'o1', name: 'Juan Pérez', role: 'Propietario', email: 'juan.perez@email.com', phone: '55-1234-5678' },
    { id: 'o2', name: 'Maria Gonzalez', role: 'Propietario', email: 'maria.g@email.com', phone: '55-8765-4321' },
    { id: 'o3', name: 'Corporativo Safe', role: 'Propietario', email: 'admin@safe.com', phone: '55-1111-2222' },
    { id: 'o4', name: 'Luis R.', role: 'Propietario', email: 'luis.r@email.com', phone: '55-3333-4444' },
];

const BUILDINGS = [
    { id: 'b1', name: 'Torre Reforma', address: 'Paseo de la Reforma 483, CDMX', totalUnits: 50 },
    { id: 'b2', name: 'Residencial Polanco', address: 'Horacio 1520, Polanco, CDMX', totalUnits: 24 }
];

const UNITS = [
    { id: 'p1', building_id: 'b1', unit_number: '101', owner_id: 'o1', indiviso: 0.85, surface_m2: 120, balance: 0 },
    { id: 'p2', building_id: 'b1', unit_number: '102', owner_id: 'o2', indiviso: 0.85, surface_m2: 120, balance: 1500.50 },
    { id: 'p3', building_id: 'b1', unit_number: 'PH-1', owner_id: 'o3', indiviso: 1.5, surface_m2: 240, balance: 0 },
    { id: 'p4', building_id: 'b2', unit_number: '5B', owner_id: 'o4', indiviso: 0.6, surface_m2: 85, balance: -200 },
];

const TICKETS = [
    { title: 'Fuga de agua en cocina', description: 'El fregadero tiene una fuga.', status: 'En Proceso', urgency: 'Alta', category: 'Plomería', unit_id: 'p1', created_at: '2023-10-25 09:00:00' },
    { title: 'Falla en aire acondicionado', description: 'No enfría.', status: 'Asignado', urgency: 'Media', category: 'Climatización', unit_id: 'p3', created_at: '2023-10-26 14:30:00' },
    { title: 'Luz parpadeante', description: 'Riesgo eléctrico.', status: 'Resuelto', urgency: 'Baja', category: 'Eléctrico', unit_id: 'p2', created_at: '2023-10-20 08:15:00' }
];

const FINANCIALS = [
    { unit_id: 'p1', type: 'INCOME', amount: 3500, description: 'Mantenimiento Octubre', date: '2023-10-01', status: 'PAID' },
    { unit_id: 'p2', type: 'INCOME', amount: 3500, description: 'Mantenimiento Octubre', date: '2023-10-01', status: 'OVERDUE' },
    { unit_id: 'p2', type: 'PENALTY', amount: 150, description: 'Interés Moratorio', date: '2023-10-15', status: 'OVERDUE' },
    { unit_id: 'p3', type: 'INCOME', amount: 6200, description: 'Mantenimiento Octubre', date: '2023-10-01', status: 'PAID' }
];

const INTERACTIONS = [
    { user_id: 'o2', type: 'AI_CHAT', summary: 'Consulta de saldo y métodos de pago.', timestamp: '2023-10-27 10:30:00', sentiment: 'NEUTRAL' },
    { user_id: 'o2', type: 'WHATSAPP', summary: 'Recordatorio de pago enviado. "Pago mañana".', timestamp: '2023-10-28 09:00:00', sentiment: 'POSITIVE' },
    { user_id: 'o1', type: 'EMAIL', summary: 'Envío de CFDI mensual.', timestamp: '2023-10-02 08:00:00', sentiment: 'NEUTRAL' }
];

const seed = async () => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        console.log('🌱 Seeding Client 360 Data...');

        // 1. UPSERT USERS
        for (const u of USERS) {
            await client.query(`
                INSERT INTO users (id, name, email, role, phone)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, email=EXCLUDED.email, role=EXCLUDED.role;
            `, [u.id, u.name, u.email, u.role, u.phone]);
        }
        console.log('✅ Users Seeded');

        // 2. UPSERT BUILDINGS
        for (const b of BUILDINGS) {
            await client.query(`
                INSERT INTO buildings (id, name, address, total_units)
                VALUES ($1, $2, $3, $4)
                ON CONFLICT (id) DO NOTHING;
            `, [UUIDS[b.id], b.name, b.address, b.totalUnits]);
        }
        console.log('✅ Buildings Seeded');

        // 3. UPSERT UNITS
        for (const u of UNITS) {
            await client.query(`
                INSERT INTO units (id, building_id, unit_number, owner_id, indiviso, surface_m2, balance)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (id) DO UPDATE SET owner_id=EXCLUDED.owner_id, balance=EXCLUDED.balance;
            `, [UUIDS[u.id], UUIDS[u.building_id], u.unit_number, u.owner_id, u.indiviso, u.surface_m2, u.balance]);
        }
        console.log('✅ Units Seeded');

        // 4. INSERT RECORDS (Clear old first to avoid dupes since valid IDs are not constrained here mostly)
        // Actually, let's just insert generically.

        // TICKETS
        for (const t of TICKETS) {
            await client.query(`
                INSERT INTO tickets (title, description, status, urgency, category, unit_id, created_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
            `, [t.title, t.description, t.status, t.urgency, t.category, UUIDS[t.unit_id], t.created_at]);
        }

        // FINANCIALS
        for (const f of FINANCIALS) {
            await client.query(`
                INSERT INTO financial_records (unit_id, type, amount, description, date, status)
                VALUES ($1, $2, $3, $4, $5, $6)
            `, [UUIDS[f.unit_id], f.type, f.amount, f.description, f.date, f.status]);
        }

        // INTERACTIONS
        for (const i of INTERACTIONS) {
            await client.query(`
                INSERT INTO interactions (user_id, type, summary, sentiment, timestamp)
                VALUES ($1, $2, $3, $4, $5)
            `, [i.user_id, i.type, i.summary, i.sentiment, i.timestamp]);
        }

        console.log('✅ Details Seeded');

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Seeding failed:', error);
    } finally {
        client.release();
        pool.end();
    }
};

seed();
