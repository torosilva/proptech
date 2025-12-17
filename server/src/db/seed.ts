import { Pool } from 'pg';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

const seed = async () => {
    const client = await pool.connect();
    try {
        console.log('🌱 Seeding Database...');

        // 1. Create a Building
        const buildingRes = await client.query(`
            INSERT INTO buildings (name, address, total_units)
            VALUES ('Torre Reforma', 'Av. Reforma 222, CDMX', 20)
            RETURNING id
        `);
        const buildingId = buildingRes.rows[0].id;
        console.log(`   - Created Building: Torre Reforma (${buildingId})`);

        // 2. Create Units
        const units = [
            { number: '101', floor: 1, m2: 120 },
            { number: '102', floor: 1, m2: 125 },
            { number: '201', floor: 2, m2: 120 },
            { number: '202', floor: 2, m2: 130 },
            { number: 'PH-01', floor: 10, m2: 300 }
        ];

        for (const u of units) {
            await client.query(`
                INSERT INTO units (building_id, unit_number, indiviso, surface_m2)
                VALUES ($1, $2, $3, $4)
            `, [buildingId, u.number, 0.05, u.m2]);
        }
        console.log(`   - Created ${units.length} units.`);

        console.log('✅ Seeding Complete!');
    } catch (error) {
        console.error('❌ Error seeding:', error);
    } finally {
        client.release();
        await pool.end();
    }
};

seed();
