import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import * as admin from 'firebase-admin';
import path from 'path';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

// Initialize Firebase Admin
try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
        const serviceAccountPath = path.resolve(__dirname, '..', process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
        const serviceAccount = require(serviceAccountPath);

        if (!admin.apps.length) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
            console.log('✅ Firebase Admin Initialized');
        }
    } else {
        console.warn('⚠️ FIREBASE_SERVICE_ACCOUNT_PATH not set. Admin SDK not initialized.');
    }
} catch (error) {
    console.error('❌ Failed to initialize Firebase Admin:', error);
}

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false } // Required for Supabase
});

// Test DB Connection
pool.connect((err, client, release) => {
    if (err) {
        console.error('❌ Error acquiring client', err.stack);
    } else {
        console.log('✅ Connected to PostgreSQL');
        release();
    }
});

// Routes
app.get('/', (req, res) => {
    res.send('PropTech API Running 🚀');
});

// --- BUILDING & DIGITAL TWIN ENDPOINTS ---

// LIST PROPERTIES (Hierarchy for Selectors + Digital Twin Data)
app.get('/api/properties', async (req, res) => {
    const client = await pool.connect();
    try {
        // Fetch buildings, units, and active tickets count
        // We use a CTE or subqueries for aggregation to keep it efficient
        const query = `
            WITH BuildingStats AS (
                SELECT 
                    u.building_id,
                    COUNT(u.id) as total_units_real,
                    COUNT(u.tenant_id) as occupied_count,
                    COUNT(CASE WHEN u.balance > 0 THEN 1 END) as delinquent_count,
                    SUM(u.balance) as total_debt
                FROM units u
                GROUP BY u.building_id
            ),
            TicketStats AS (
                SELECT 
                    u.building_id,
                    COUNT(t.id) as active_tickets
                FROM tickets t
                JOIN units u ON t.unit_id = u.id
                WHERE t.status NOT IN ('Resuelto', 'Cerrado')
                GROUP BY u.building_id
            ),
            FinancialStats AS (
                SELECT 
                   u.building_id,
                   SUM(fr.amount) as total_income
                FROM financial_records fr
                JOIN units u ON fr.unit_id = u.id
                WHERE fr.type = 'INCOME' AND fr.status = 'PAID'
                GROUP BY u.building_id
            )
            SELECT 
                b.id as building_id, b.name as building_name, b.address, b.total_units,
                b.documents, b.equipment,
                u.id as unit_id, u.unit_number, u.tenant_id, u.owner_id, u.balance,
                bs.occupied_count, bs.delinquent_count, bs.total_debt,
                COALESCE(ts.active_tickets, 0) as active_tickets,
                COALESCE(fs.total_income, 0) as total_income
            FROM buildings b
            LEFT JOIN units u ON b.id = u.building_id
            LEFT JOIN BuildingStats bs ON b.id = bs.building_id
            LEFT JOIN TicketStats ts ON b.id = ts.building_id
            LEFT JOIN FinancialStats fs ON b.id = fs.building_id
            ORDER BY b.name, u.unit_number
        `;
        const result = await client.query(query);

        // Group by building
        const buildingsMap = new Map();
        result.rows.forEach(row => {
            if (!buildingsMap.has(row.building_id)) {
                // Calculate Health Metrics
                const totalUnitsReal = row.total_units || 1; // Avoid div by 0
                const occupancyRate = row.occupied_count ? (row.occupied_count / totalUnitsReal) * 100 : 0;
                const delinquencyRate = row.delinquent_count ? (row.delinquent_count / totalUnitsReal) * 100 : 0;

                // Maintenance Health: Simple logic based on active tickets vs size
                let maintHealth = 'EXCELLENT';
                if (row.active_tickets > 5) maintHealth = 'FAIR';
                if (row.active_tickets > 10) maintHealth = 'CRITICAL';

                // New Indicators
                const totalIncome = parseFloat(row.total_income) || 0;
                const emergencyFund = totalIncome * 0.10; // 10% Reserve

                // Mock ROI: Random between 8% and 12% for realism if no real data
                // In a real app, this would be Net Income / Property Value
                const roi = 8 + (row.building_name.length % 5);

                buildingsMap.set(row.building_id, {
                    id: row.building_id,
                    name: row.building_name,
                    address: row.address,
                    totalUnits: row.total_units,
                    documents: row.documents || [],
                    equipment: row.equipment || [],
                    metrics: {
                        occupancyRate: Math.round(occupancyRate),
                        delinquencyRate: Math.round(delinquencyRate),
                        totalDebt: row.total_debt || 0,
                        activeTickets: row.active_tickets,
                        maintenanceStatus: maintHealth,
                        csat: 5.0, // Hardcoded as requested
                        totalIncome,
                        emergencyFund,
                        roi
                    },
                    units: []
                });
            }
            if (row.unit_id) {
                buildingsMap.get(row.building_id).units.push({
                    id: row.unit_id,
                    number: row.unit_number,
                    isOccupied: !!row.tenant_id,
                    balance: row.balance
                });
            }
        });

        res.json(Array.from(buildingsMap.values()));
    } catch (error) {
        console.error('Error fetching properties:', error);
        res.status(500).json({ error: 'Failed to fetch properties' });
    } finally {
        client.release();
    }
});

// CREATE BUILDING
app.post('/api/buildings', async (req, res) => {
    const { name, address, totalUnits } = req.body;
    const client = await pool.connect();
    try {
        const result = await client.query(
            'INSERT INTO buildings (name, address, total_units) VALUES ($1, $2, $3) RETURNING *',
            [name, address, totalUnits]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating building:', error);
        res.status(500).json({ error: 'Failed to create building' });
    } finally {
        client.release();
    }
});

// UPDATE BUILDING ASSETS (Docs & Equipment)
app.put('/api/buildings/:id/assets', async (req, res) => {
    const { id } = req.params;
    const { documents, equipment } = req.body; // Expects JSON arrays

    const client = await pool.connect();
    try {
        let query = 'UPDATE buildings SET updated_at = NOW()';
        const values = [];
        let paramIndex = 1;

        if (documents) {
            query += `, documents = $${paramIndex}`;
            values.push(JSON.stringify(documents));
            paramIndex++;
        }
        if (equipment) {
            query += `, equipment = $${paramIndex}`;
            values.push(JSON.stringify(equipment));
            paramIndex++;
        }

        query += ` WHERE id = $${paramIndex} RETURNING *`;
        values.push(id);

        const result = await client.query(query, values);
        res.json(result.rows[0]);
    } catch (error: any) {
        console.error('Error updating assets:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// CREATE USER ENDPOINT
// This replaces the client-side logic to ensure Atomicity and Security
app.post('/api/users', async (req, res) => {
    const { email, password, name, role, phone, unitId } = req.body;

    // Basic validation
    if (!email || !password || !name || !role) {
        // @ts-ignore
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN'); // Start Transaction

        // 1. Create User in Firebase Auth
        let firebaseUid;
        try {
            const userRecord = await admin.auth().createUser({
                email,
                password,
                displayName: name,
            });
            firebaseUid = userRecord.uid;

            // Set Custom Claims for Role (Optional but recommended)
            await admin.auth().setCustomUserClaims(firebaseUid, { role });

        } catch (authError: any) {
            console.error('Firebase Auth Error:', authError);
            throw new Error(`Auth Creation Failed: ${authError.message}`);
        }

        // 2. Create User in PostgreSQL
        const insertQuery = `
            INSERT INTO users (id, name, email, role, phone, force_password_reset)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;
        // force_password_reset = true for new users created by admin
        const values = [firebaseUid, name, email, role, phone, true];

        const result = await client.query(insertQuery, values);

        // 3. Assign Unit if provided
        if (unitId) {
            let updateUnitQuery = '';
            if (role === 'Inquilino') { // Role.TENANT
                updateUnitQuery = 'UPDATE units SET tenant_id = $1 WHERE id = $2';
            } else if (role === 'Propietario') { // Role.OWNER
                updateUnitQuery = 'UPDATE units SET owner_id = $1 WHERE id = $2';
            }

            if (updateUnitQuery) {
                await client.query(updateUnitQuery, [firebaseUid, unitId]);
            }
        }

        await client.query('COMMIT'); // Commit Transaction

        // @ts-ignore
        res.status(201).json({
            message: 'User created successfully',
            user: result.rows[0],
            tempPassword: password // Return temp password so Admin can share it
        });

    } catch (error: any) {
        await client.query('ROLLBACK'); // Rollback if any step fails
        console.error('Error creating user:', error);

        // If Firebase created user but DB failed, we might want to delete from Firebase manually
        // But Transaction ROLLBACK handles DB side cleanly.

        // @ts-ignore
        res.status(500).json({ error: error.message || 'Internal Server Error' });
    } finally {
        client.release();
    }
});

// LIST USERS (From DB)
app.get('/api/users', async (req, res) => {
    const client = await pool.connect();
    try {
        // COALESCE to get unit info whether user is tenant or owner
        const query = `
            SELECT u.*, 
                   un.id as unit_id, un.unit_number, un.building_id,
                   b.name as building_name
            FROM users u
            LEFT JOIN units un ON u.id = un.tenant_id OR u.id = un.owner_id
            LEFT JOIN buildings b ON un.building_id = b.id
            ORDER BY u.created_at DESC
        `;
        const result = await client.query(query);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    } finally {
        client.release();
    }
});

// UPDATE USER
app.put('/api/users/:id', async (req, res) => {
    const { id } = req.params;
    const { name, email, role, phone, unitId } = req.body;

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Update Postres
        const updateQuery = `
            UPDATE users 
            SET name = $1, email = $2, role = $3, phone = $4, updated_at = NOW()
            WHERE id = $5
            RETURNING *
        `;
        const result = await client.query(updateQuery, [name, email, role, phone, id]);

        if (result.rowCount === 0) {
            throw new Error('User not found in Database');
        }

        // 2. Update Firebase Auth (Email/Name)
        await admin.auth().updateUser(id, {
            email,
            displayName: name
        });

        // 3. Update Unit Assignment
        // First clear old assignments for this user to avoid duplicates if moving units
        if (role === 'Inquilino') {
            await client.query('UPDATE units SET tenant_id = NULL WHERE tenant_id = $1', [id]);
            if (unitId) await client.query('UPDATE units SET tenant_id = $1 WHERE id = $2', [id, unitId]);
        } else if (role === 'Propietario') {
            await client.query('UPDATE units SET owner_id = NULL WHERE owner_id = $1', [id]);
            if (unitId) await client.query('UPDATE units SET owner_id = $1 WHERE id = $2', [id, unitId]);
        }

        await client.query('COMMIT');
        res.json({ message: 'User updated', user: result.rows[0] });
    } catch (error: any) {
        await client.query('ROLLBACK');
        console.error('Error updating user:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// DELETE USER
app.delete('/api/users/:id', async (req, res) => {
    const { id } = req.params;
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Delete from Postgres
        await client.query('DELETE FROM users WHERE id = $1', [id]);

        // 2. Delete from Firebase Auth
        await admin.auth().deleteUser(id);

        await client.query('COMMIT');
        res.json({ message: 'User deleted successfully' });
    } catch (error: any) {
        await client.query('ROLLBACK');
        console.error('Error deleting user:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// CLIENT 360 DETAILS
app.get('/api/users/:userId/360', async (req, res) => {
    const { userId } = req.params;
    const client = await pool.connect();
    try {
        // 1. Get User Units with Building Name
        const unitsQuery = `
            SELECT u.id, u.unit_number, u.building_id, u.balance, b.name as building_name
            FROM units u
            JOIN buildings b ON u.building_id = b.id
            WHERE u.owner_id = $1 OR u.tenant_id = $1
        `;
        const unitsResult = await client.query(unitsQuery, [userId]);
        const unitIds = unitsResult.rows.map(u => u.id);

        // 2. Get Financials (linked to units)
        let financials = [];
        if (unitIds.length > 0) {
            const financialsQuery = `
                SELECT * FROM financial_records 
                WHERE unit_id = ANY($1) 
                ORDER BY date DESC
            `;
            const finResult = await client.query(financialsQuery, [unitIds]);
            financials = finResult.rows;
        }

        // 3. Get Tickets (linked to units + reporter)
        let tickets = [];
        if (unitIds.length > 0) {
            const ticketsQuery = `
                SELECT * FROM tickets 
                WHERE unit_id = ANY($1) OR reporter_id = $2
                ORDER BY created_at DESC
            `;
            const ticketsResult = await client.query(ticketsQuery, [unitIds, userId]);
            tickets = ticketsResult.rows;
        }

        // 4. Get Interactions (linked to user)
        const interactionsQuery = `
            SELECT * FROM interactions 
            WHERE user_id = $1 
            ORDER BY timestamp DESC
        `;
        const interactionsResult = await client.query(interactionsQuery, [userId]);

        res.json({
            units: unitsResult.rows,
            financials,
            tickets,
            interactions: interactionsResult.rows
        });

    } catch (error) {
        console.error('Error fetching client 360:', error);
        res.status(500).json({ error: 'Failed to fetch client details' });
    } finally {
        client.release();
    }
});

// --- FINANCIALS ENDPOINTS ---

// LIST FINANCIALS (Global)
app.get('/api/financials', async (req, res) => {
    const client = await pool.connect();
    try {
        const query = `
            SELECT 
                fr.*,
                u.unit_number,
                b.name as building_name,
                COALESCE(ut.name, uo.name) as tenant_name,
                COALESCE(ut.role, uo.role) as user_role
            FROM financial_records fr
            JOIN units u ON fr.unit_id = u.id
            JOIN buildings b ON u.building_id = b.id
            LEFT JOIN users ut ON u.tenant_id = ut.id
            LEFT JOIN users uo ON u.owner_id = uo.id
            ORDER BY fr.date DESC
        `;
        const result = await client.query(query);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching financials:', error);
        res.status(500).json({ error: 'Failed to fetch financials' });
    } finally {
        client.release();
    }
});

// CREATE FINANCIAL RECORD
app.post('/api/financials', async (req, res) => {
    const { unitId, amount, type, description, date, status } = req.body;

    if (!unitId || !amount || !description || !date) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const client = await pool.connect();
    try {
        const query = `
            INSERT INTO financial_records (unit_id, amount, type, description, date, status)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;
        const result = await client.query(query, [unitId, amount, type || 'INCOME', description, date, status || 'PENDING']);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating financial record:', error);
        res.status(500).json({ error: 'Failed to create financial record' });
    } finally {
        client.release();
    }
});

// UPDATE FINANCIAL RECORD
app.put('/api/financials/:id', async (req, res) => {
    const { id } = req.params;
    const { status, amount, description } = req.body;

    const client = await pool.connect();
    try {
        // Build dynamic update query
        let query = 'UPDATE financial_records SET ';
        const values = [];
        let paramIndex = 1;

        if (status) {
            query += `status = $${paramIndex}, `;
            values.push(status);
            paramIndex++;
        }
        if (amount) {
            query += `amount = $${paramIndex}, `;
            values.push(amount);
            paramIndex++;
        }
        if (description) {
            query += `description = $${paramIndex}, `;
            values.push(description);
            paramIndex++;
        }

        // Remove trailing comma
        query = query.slice(0, -2);
        query += ` WHERE id = $${paramIndex} RETURNING *`;
        values.push(id);

        const result = await client.query(query, values);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Record not found' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating financial record:', error);
        res.status(500).json({ error: 'Failed to update financial record' });
    } finally {
        client.release();
    }
});


// --- VISITOR MANAGEMENT (RESIDENT FEATURES) ---

// REGISTER VISITOR (QR Generation)
app.post('/api/visitors', async (req, res) => {
    const { hostUnitId, visitorName, date } = req.body;

    if (!hostUnitId || !visitorName || !date) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const client = await pool.connect();
    try {
        // Generate simple 6-digit access code (Mock QR Logic)
        const accessCode = Math.floor(100000 + Math.random() * 900000).toString();

        const result = await client.query(
            `INSERT INTO visitors (host_unit_id, visitor_name, date, access_code, status) 
             VALUES ($1, $2, $3, $4, 'PENDING') 
             RETURNING *`,
            [hostUnitId, visitorName, date, accessCode]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error registering visitor:', error);
        res.status(500).json({ error: 'Failed to register visitor' });
    } finally {
        client.release();
    }
});

// LIST VISITORS (For Resident History)
app.get('/api/units/:unitId/visitors', async (req, res) => {
    const { unitId } = req.params;
    const client = await pool.connect();
    try {
        const result = await client.query(
            `SELECT * FROM visitors WHERE host_unit_id = $1 ORDER BY date DESC, created_at DESC`,
            [unitId]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching visitors:', error);
        res.status(500).json({ error: 'Failed to fetch visitors' });
    } finally {
        client.release();
    }
});

// Start Server
app.listen(port, () => {
    console.log(`⚡️ Server is running at http://localhost:${port}`);
});
