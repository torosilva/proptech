import dotenv from 'dotenv';
import { Pool } from 'pg';

import path from 'path';
import fs from 'fs';

const possiblePaths = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '.env.local'),
    path.resolve(process.cwd(), 'server/.env')
];

let envLoaded = false;
for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
        console.log(`Loading env from: ${p}`);
        dotenv.config({ path: p });
        envLoaded = true;
        // Don't break, load all to ensure we get DATABASE_URL
    }
}
if (!envLoaded) console.warn('⚠️ No .env file found in expected locations.');

const dbUrl = process.env.DATABASE_URL;
console.log(`🔌 Connecting to DB: ${dbUrl ? 'FOUND' : 'MISSING'} (${dbUrl?.split('@')[1] || 'Unknown Host'})`);

const pool = new Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
});

async function migrate() {
    const client = await pool.connect();
    try {
        console.log('🔄 Checking database columns...');

        await client.query(`
            ALTER TABLE buildings
            ADD COLUMN IF NOT EXISTS documents JSONB DEFAULT '[]',
            ADD COLUMN IF NOT EXISTS equipment JSONB DEFAULT '[]',
            ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        `);

        console.log('✅ Columns verified/added successfully.');
    } catch (error: any) {
        console.error('❌ Migration failed:', error.message || error);
    } finally {
        client.release();
        pool.end();
    }
}

migrate();
