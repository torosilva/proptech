import { Pool } from 'pg';
import * as admin from 'firebase-admin';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Configuration
const KEEP_EMAIL = 'torosilva@gmail.com';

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
    }
} catch (error) {
    console.error('❌ Failed to initialize Firebase Admin:', error);
    process.exit(1);
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

const cleanup = async () => {
    console.log(`🛡️ SAFETY CHECK: Checking for Admin ${KEEP_EMAIL}...`);

    // SAFETY CHECK: Ensure Admin exists in Auth or we warn
    try {
        await admin.auth().getUserByEmail(KEEP_EMAIL);
        console.log(`✅ Admin ${KEEP_EMAIL} found. Proceeding with cleanup.`);
    } catch (e) {
        console.warn(`⚠️ WARNING: Admin ${KEEP_EMAIL} not found in Auth. Proceeding carefully...`);
    }

    const client = await pool.connect();

    try {
        // 1. Clean PostgreSQL
        console.log('🧹 Cleaning PostgreSQL users...');
        const pgRes = await client.query('DELETE FROM users WHERE email != $1 RETURNING email', [KEEP_EMAIL]);
        console.log(`   - Deleted ${pgRes.rowCount} users from PostgreSQL.`);

        // 2. Clean Firebase Auth
        console.log('🧹 Cleaning Firebase Auth users...');
        let nextPageToken;
        let deletedAuthCount = 0;
        do {
            const listUsersResult = await admin.auth().listUsers(1000, nextPageToken);
            const uidsToDelete = listUsersResult.users
                .filter(u => u.email !== KEEP_EMAIL)
                .map(u => u.uid);

            if (uidsToDelete.length > 0) {
                await admin.auth().deleteUsers(uidsToDelete);
                deletedAuthCount += uidsToDelete.length;
                console.log(`   - Deleted batch of ${uidsToDelete.length} users.`);
            }
            nextPageToken = listUsersResult.pageToken;
        } while (nextPageToken);
        console.log(`   - Total Auth users deleted: ${deletedAuthCount}`);

        // 3. Clean Firestore (Legacy)
        console.log('🧹 Cleaning Firestore (users collection)...');
        const firestore = admin.firestore();
        const snapshot = await firestore.collection('users').get();
        let deletedFirestoreCount = 0;

        const batch = firestore.batch();
        let batchCount = 0;

        for (const doc of snapshot.docs) {
            const userData = doc.data();
            if (userData.email !== KEEP_EMAIL) {
                batch.delete(doc.ref);
                batchCount++;
                deletedFirestoreCount++;
            }
        }

        if (batchCount > 0) {
            await batch.commit();
        }
        console.log(`   - Deleted ${deletedFirestoreCount} documents from Firestore.`);

        console.log('✨ Cleanup Complete!');
    } catch (error) {
        console.error('❌ Error during cleanup:', error);
    } finally {
        client.release();
        await pool.end();
    }
};

cleanup();
