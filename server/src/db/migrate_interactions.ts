
import dotenv from 'dotenv';
import { Pool } from 'pg';
import path from 'path';

// Load environment variables correctly
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), 'server', '.env') });

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

const migrate = async () => {
    const client = await pool.connect();
    try {
        console.log('🔄 Starting Interactions Table Migration...');

        await client.query(`
            CREATE TABLE IF NOT EXISTS interactions (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
                type TEXT NOT NULL CHECK (type IN ('AI_CHAT', 'EMAIL', 'CALL', 'WHATSAPP')),
                summary TEXT NOT NULL,
                sentiment TEXT CHECK (sentiment IN ('POSITIVE', 'NEUTRAL', 'NEGATIVE')),
                timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        `);

        console.log('✅ Interactions table created successfully.');
    } catch (error) {
        console.error('❌ Migration failed:', error);
    } finally {
        client.release();
        pool.end();
    }
};

migrate();
