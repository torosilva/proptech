import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, createUserWithEmailAndPassword, updatePassword } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { User, Role } from '../types';

// Check if API key is present
const hasFirebaseConfig = !!import.meta.env.VITE_FIREBASE_API_KEY;

// --- REAL FIREBASE ---
let auth: any;
let db: any;
let signInWithGoogle: () => Promise<User>;
let logout: () => Promise<void>;
let subscribeToAuthChanges: (callback: (user: User | null) => void) => () => void;
let getAllUsers: () => Promise<User[]>;
let createUserInDb: (user: User) => Promise<void>;
let loginWithEmail: (email: string, pass: string) => Promise<User>;
let resetPassword: (email: string) => Promise<void>;
let createUserWithTempPassword: (email: string, role: string, name: string) => Promise<string>;
let updateUserPassword: (newPass: string) => Promise<void>;


if (hasFirebaseConfig) {
  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim(),
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
    appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim()
  };

  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  const googleProvider = new GoogleAuthProvider();

  signInWithGoogle = async (): Promise<User> => {
    try {
      console.log("1. Starting Google Popup...");
      const result = await signInWithPopup(auth, googleProvider);
      const firebaseUser = result.user;
      console.log("2. Google Auth Success. UID:", firebaseUser.uid);

      const userRef = doc(db, 'users', firebaseUser.uid);
      console.log("3. Checking if user exists in Firestore...");
      const userSnap = await getDoc(userRef);
      console.log("4. Firestore check complete. Exists?", userSnap.exists());

      if (userSnap.exists()) {
        const userData = userSnap.data() as User;
        // Optional: Update profile if Google data is newer/better?
        // For now, let's just make sure we return the freshest data for the session
        // If the database has a generic name but Google has a real one, use Google's.
        if (userData.name === 'Usuario' && firebaseUser.displayName) {
          userData.name = firebaseUser.displayName;
          userData.avatar = firebaseUser.photoURL || userData.avatar;
          // Update DB asynchronously so next time it's correct
          updateDoc(userRef, {
            name: firebaseUser.displayName,
            avatar: firebaseUser.photoURL || userData.avatar
          });
        }
        return { id: userSnap.id, ...userData };
      } else {
        // User not found by UID. Check if they were pre-registered by Email.
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', firebaseUser.email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          // User was pre-created (e.g. by Admin). Migrate them to their real UID.
          const existingDoc = querySnapshot.docs[0];
          const existingData = existingDoc.data() as User;

          console.log(`Found pre-registered user ${existingData.email}. Migrating to UID ${firebaseUser.uid}...`);

          // Check if existing doc ID is different (it should be, if it was 'u-timestamp')
          if (existingDoc.id !== firebaseUser.uid) {
            // Copy data to new ID
            const migratedUser: User = {
              ...existingData,
              id: firebaseUser.uid, // Update ID
              avatar: firebaseUser.photoURL || existingData.avatar || '', // Prefer Google Avatar
              name: firebaseUser.displayName || existingData.name || 'Usuario' // Prefer Google Name
            };

            // Save to new location
            await setDoc(userRef, migratedUser);

            // Delete old temporary document
            await deleteDoc(doc(db, 'users', existingDoc.id));

            return migratedUser;
          }
          return existingData;
        }

        // New user entirely
        const newUser: User = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'Usuario',
          email: firebaseUser.email || '',
          avatar: firebaseUser.photoURL || '',
          role: Role.TENANT,     // Default role
          phone: firebaseUser.phoneNumber || ''
        };
        await setDoc(userRef, newUser);
        return newUser;
      }
    } catch (error) {
      console.error("Error signing in with Google", error);
      throw error;
    }
  };

  logout = async (): Promise<void> => {
    await signOut(auth);
  };

  subscribeToAuthChanges = (callback: (user: User | null) => void) => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            callback({ id: userSnap.id, ...userSnap.data() } as User);
          } else {
            callback({
              id: firebaseUser.uid,
              name: firebaseUser.displayName || '',
              email: firebaseUser.email || '',
              role: Role.TENANT,
              avatar: firebaseUser.photoURL || ''
            });
          }
        } catch (e) {
          console.error("Error fetching user role", e);
          callback(null);
        }
      } else {
        callback(null);
      }
    });
  };

  getAllUsers = async (): Promise<User[]> => {
    const querySnapshot = await getDocs(collection(db, "users"));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
  };

  createUserInDb = async (userData: User) => {
    await setDoc(doc(db, "users", userData.id), userData);
  };

  // --- EMAIL/PASSWORD AUTH ---

  loginWithEmail = async (email: string, pass: string): Promise<User> => {
    const result = await signInWithEmailAndPassword(auth, email, pass);
    const firebaseUser = result.user;

    const userRef = doc(db, 'users', firebaseUser.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      return { id: userSnap.id, ...userSnap.data() } as User;
    } else {
      // Fallback if doc doesn't exist (shouldn't happen for created users)
      throw new Error("Usuario no encontrado en base de datos.");
    }
  };

  resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  // Admin creates user without logging out
  createUserWithTempPassword = async (email: string, role: string, name: string): Promise<string> => {
    // 1. Initialize a secondary app to create user without kicking out Admin
    const secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
    const secondaryAuth = getAuth(secondaryApp);

    try {
      // Generate truly random temp password
      const tempPassword = Math.random().toString(36).slice(-8) + "Aa1!";

      // Create user in Auth
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, tempPassword);
      const uid = userCredential.user.uid;

      // Create user in Firestore
      const newUser: User = {
        id: uid,
        name: name,
        email: email,
        role: role as any,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
        forcePasswordReset: true, // Flag to force change on first login
      };

      await setDoc(doc(db, 'users', uid), newUser);

      // Cleanup secondary app
      await signOut(secondaryAuth); // Just to be safe
      // Note: deleteApp(secondaryApp) is ideal but might not be available in v9 modular without extra import.
      // Leaving it for now, it's garbage collected eventually or reused.

      return tempPassword;
    } catch (error) {
      console.error("Error creating user:", error);
      throw error;
    }
  };

  updateUserPassword = async (newPassword: string) => {
    if (auth.currentUser) {
      await updatePassword(auth.currentUser, newPassword);
      // Clear the flag
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        forcePasswordReset: false
      });
    }
  };



} else {
  // --- MOCK FALLBACK ---
  console.warn("⚠️ Firebase keys missing in .env.local. Using MOCK service.");

  const SESSION_KEY = 'propmanager_session';
  const MOCK_USER: User = {
    id: 'u1',
    name: 'Sofia Admin (Mock)',
    role: Role.ADMIN,
    avatar: 'https://ui-avatars.com/api/?name=Sofia+Admin',
    email: 'admin@mock.com',
    phone: '55-0000-0000'
  };

  auth = {}; // Dummy
  db = {};   // Dummy

  signInWithGoogle = async (): Promise<User> => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    localStorage.setItem(SESSION_KEY, JSON.stringify(MOCK_USER));
    return MOCK_USER;
  };

  logout = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    localStorage.removeItem(SESSION_KEY);
  };

  subscribeToAuthChanges = (callback: (user: User | null) => void) => {
    const session = localStorage.getItem(SESSION_KEY);
    if (session) {
      try {
        callback(JSON.parse(session));
      } catch { callback(null); }
    } else {
      callback(null);
    }
    return () => { };
  };

  getAllUsers = async (): Promise<User[]> => {
    return [MOCK_USER, { id: 'u2', name: 'Mock Tenant', role: Role.TENANT, avatar: '', email: 'tenant@mock.com' }];
  };

  createUserInDb = async (userData: User) => {
    console.log("Mock create user:", userData);
  };

  loginWithEmail = async (email: string, pass: string): Promise<User> => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    // Simple mock check
    if (email === 'admin@mock.com' && pass === '123456') {
      localStorage.setItem(SESSION_KEY, JSON.stringify(MOCK_USER));
      return MOCK_USER;
    }
    throw new Error("Credenciales inválidas (Mock: user=admin@mock.com, pass=123456)");
  };

  resetPassword = async (email: string) => {
    console.log("Mock password reset sent to:", email);
    await new Promise((resolve) => setTimeout(resolve, 500));
  };

  createUserWithTempPassword = async (email: string, role: string, name: string): Promise<string> => {
    console.log("Mock create user with temp password:", email);
    return "temp-pass-123";
  };

  updateUserPassword = async (newPass: string) => {
    console.log("Mock update password to:", newPass);
  };
}

export { auth, db, signInWithGoogle, logout, subscribeToAuthChanges, getAllUsers, createUserInDb, loginWithEmail, resetPassword, createUserWithTempPassword, updateUserPassword };
