
import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import path from 'path';

// Load environment variables
const envPath = path.resolve(process.cwd(), '.env.local');
dotenv.config({ path: envPath });

// Fallback for server/.env if needed
if (!process.env.DATABASE_URL) {
    const serverEnvPath = path.resolve(process.cwd(), 'server/.env');
    dotenv.config({ path: serverEnvPath });
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function migrate() {
    const client = await pool.connect();
    try {
        console.log('Starting RBAC Migration...');

        // 1. Update Users Table Roles
        // We need to drop the existing check constraint and add a new one
        console.log('Updating users table roles...');
        try {
            await client.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;`);
            await client.query(`
            ALTER TABLE users 
            ADD CONSTRAINT users_role_check 
            CHECK (role IN ('SUPER_ADMIN', 'ADMIN_BUILDING', 'RESIDENT', 'Administrador', 'Propietario', 'Inquilino', 'Gerente', 'Especialista'));
        `); // Keeping old roles temporarily for backward compatibility, adding new ones
            console.log(' - Users roles updated.');
        } catch (e) {
            console.error(' - Error updating users roles:', e);
        }

        // 2. Create Visitors Table
        console.log('Creating visitors table...');
        await client.query(`
      CREATE TABLE IF NOT EXISTS visitors (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        host_unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
        visitor_name TEXT NOT NULL,
        access_code TEXT UNIQUE, -- Simple 6 digit code
        date DATE NOT NULL,
        status TEXT CHECK (status IN ('PENDING', 'ACTIVE', 'COMPLETED', 'EXPIRED')) DEFAULT 'PENDING',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
        console.log(' - Visitors table created.');

        console.log('Migration completed successfully.');
    } catch (err) {
        console.error('Migration failed:', err);
    } finally {
        client.release();
        await pool.end();
    }
}

migrate();
