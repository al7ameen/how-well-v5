import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getDatabase, Database, connectDatabaseEmulator } from 'firebase/database';
import { getAuth, Auth, connectAuthEmulator } from 'firebase/auth';

// Firebase client initialization
// Environment variables must be set in .env.local

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
};

// Check if we should use emulator
const useEmulator = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_MODE === 'true';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Database | null = null;

// Lazy initialization function
const initFirebase = () => {
  if (typeof window === 'undefined') return null;
  
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getDatabase(app);

    // Connect to emulator if enabled
    if (useEmulator) {
      const authUrl = 'http://localhost:9099';
      
      try {
        connectAuthEmulator(auth, authUrl);
        connectDatabaseEmulator(db, 'localhost', 9000);
      } catch (error) {
        console.warn('Failed to connect to Firebase emulators:', error);
      }
    }
  } else {
    app = getApps()[0];
    auth = getAuth(app);
    db = getDatabase(app);
  }

  return { app, auth, db };
};

// Export functions that initialize on first call
export const getFirebase = () => {
  if (!app || !auth || !db) {
    return initFirebase();
  }
  return { app, auth, db };
};

// Legacy exports for compatibility
export { app, auth, db };
