import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false } // Required for Supabase in some envs
});

const runMigration = async () => {
    try {
        console.log('🔌 Connecting to database...');
        const client = await pool.connect();

        console.log('📄 Reading schema file...');
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        console.log('🚀 Executing SQL migration...');
        await client.query(schemaSql);

        console.log('✅ Migration completed successfully! Tables created.');
        client.release();
    } catch (err) {
        console.error('❌ Migration failed:', err);
    } finally {
        await pool.end();
    }
};

runMigration();
