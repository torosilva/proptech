import { Pool } from 'pg';
import * as admin from 'firebase-admin';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

// Initialize Firebase Admin (Copying logic from index.ts)
try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
        const serviceAccountPath = path.resolve(__dirname, '../..', process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
        const serviceAccount = require(serviceAccountPath);

        if (!admin.apps.length) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
            console.log('✅ Firebase Admin Initialized');
        }
    } else {
        console.warn('⚠️ FIREBASE_SERVICE_ACCOUNT_PATH not set. Using mocked auth or failing.');
    }
} catch (error) {
    console.error('❌ Failed to initialize Firebase Admin:', error);
}

const FIRST_NAMES = ['Juan', 'Maria', 'Pedro', 'Ana', 'Luis', 'Sofia', 'Carlos', 'Lucia', 'Miguel', 'Elena'];
const LAST_NAMES = ['Lopez', 'Garcia', 'Martinez', 'Rodriguez', 'Gonzalez', 'Hernandez', 'Perez', 'Sanchez', 'Ramirez', 'Torres'];

const getRandomName = () => `${FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]}`;

async function seedTenants() {
    const client = await pool.connect();
    try {
        console.log('🌱 Starting Tenant & Fee Seeding...');

        // 1. Get All Buildings
        const buildingsRes = await client.query('SELECT * FROM buildings');
        const buildings = buildingsRes.rows;

        for (const building of buildings) {
            console.log(`Processing Building: ${building.name} (${building.id})`);

            // 2. Ensure 10 Units exist (or fetch existings)
            let unitsRes = await client.query('SELECT * FROM units WHERE building_id = $1', [building.id]);
            let units = unitsRes.rows;

            if (units.length < 10) {
                const unitsNeeded = 10 - units.length;
                console.log(`  Creating ${unitsNeeded} new units...`);
                for (let i = 0; i < unitsNeeded; i++) {
                    const unitNum = `Auto-${units.length + i + 101}`;
                    const newUnit = await client.query(
                        `INSERT INTO units (building_id, unit_number, indiviso, surface_m2) 
                         VALUES ($1, $2, 0.01, 100) RETURNING *`,
                        [building.id, unitNum]
                    );
                    units.push(newUnit.rows[0]);
                }
            }

            // Limit to processing first 10 units for this request
            const targetUnits = units.slice(0, 10);

            // 3. Create Tenants and Assign
            for (const unit of targetUnits) {
                if (unit.tenant_id) {
                    // Skip if already has tenant (optional: or add fees to existing)
                    // We'll just add fees to existing too
                    console.log(`    Unit ${unit.unit_number} has tenant ${unit.tenant_id}, adding fees...`);
                } else {
                    // Create new Tenant User
                    const name = getRandomName();
                    const email = `tenant.${uuidv4().substring(0, 8)}@example.com`;
                    const password = 'password123';

                    let uid;
                    try {
                        const userRecord = await admin.auth().createUser({
                            email,
                            password,
                            displayName: name,
                        });
                        uid = userRecord.uid;
                        await admin.auth().setCustomUserClaims(uid, { role: 'Inquilino' });
                    } catch (e: any) {
                        console.error(`    Failed to create Firebase User: ${e.message}. Generating random UUID for DB only.`);
                        uid = uuidv4(); // Fallback for DB only testing
                    }

                    // Insert into DB
                    await client.query(
                        `INSERT INTO users (id, name, email, role, force_password_reset)
                         VALUES ($1, $2, $3, 'Inquilino', true)
                         ON CONFLICT (id) DO NOTHING`,
                        [uid, name, email]
                    );

                    // Assign to Unit
                    await client.query('UPDATE units SET tenant_id = $1 WHERE id = $2', [uid, unit.id]);
                    unit.tenant_id = uid; // Update local obj
                    console.log(`    Created Tenant ${name} for Unit ${unit.unit_number}`);
                }

                // 4. Generate Maintenance Fees (Jan - Dec) for Current Year
                const currentYear = new Date().getFullYear();
                const months = [
                    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
                ];

                for (let i = 0; i < 12; i++) {
                    // Start of month date
                    const dateStr = `${currentYear}-${(i + 1).toString().padStart(2, '0')}-05`; // Due on 5th
                    const monthName = months[i];

                    // Determine Status: Past months = PAID (randomly OVERDUE?), Future = PENDING
                    const now = new Date();
                    const feeDate = new Date(dateStr);
                    let status = 'PENDING';

                    if (feeDate < now) {
                        status = Math.random() > 0.1 ? 'PAID' : 'OVERDUE'; // 90% paid rate
                    }

                    await client.query(
                        `INSERT INTO financial_records (unit_id, type, amount, description, date, status)
                         VALUES ($1, 'INCOME', 5000.00, $2, $3, $4)`,
                        [
                            unit.id,
                            `Cuota de Mantenimiento ${monthName}`,
                            dateStr,
                            status
                        ]
                    );
                }
            }
        }

        console.log('✅ Seeding Complete');

    } catch (e) {
        console.error('Error seeding:', e);
    } finally {
        client.release();
        await pool.end();
        process.exit(0);
    }
}

seedTenants();
