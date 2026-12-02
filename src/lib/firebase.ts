import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import rawAppletConfig from '../../firebase-applet-config.json';

function isValidConfigValue(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('${') && trimmed.endsWith('}')) return false;
  if (/^(SUA_|SEU_|MY_|YOUR_|REPLACE_)/i.test(trimmed)) return false;
  return true;
}

function pickValue(envVal: unknown, jsonVal: unknown): string {
  if (isValidConfigValue(envVal)) return envVal.trim();
  if (isValidConfigValue(jsonVal)) return jsonVal.trim();
  return '';
}

const resolvedConfig = {
  apiKey: pickValue(import.meta.env.VITE_FIREBASE_API_KEY, rawAppletConfig.apiKey),
  authDomain: pickValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, rawAppletConfig.authDomain),
  projectId: pickValue(import.meta.env.VITE_FIREBASE_PROJECT_ID, rawAppletConfig.projectId),
  storageBucket: pickValue(
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    rawAppletConfig.storageBucket
  ),
  messagingSenderId: pickValue(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    rawAppletConfig.messagingSenderId
  ),
  appId: pickValue(import.meta.env.VITE_FIREBASE_APP_ID, rawAppletConfig.appId),
  measurementId: pickValue(
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
    rawAppletConfig.measurementId
  ),
};

const firestoreDatabaseId = pickValue(
  import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ??
    import.meta.env.VITE_FIREBASE_DATABASE_ID,
  rawAppletConfig.firestoreDatabaseId
);

export const missingConfigFields = (
  ['apiKey', 'authDomain', 'projectId', 'appId'] as const
).filter((key) => !resolvedConfig[key]);

export const isFirebaseConfigured = missingConfigFields.length === 0;

let app: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(resolvedConfig);
  dbInstance = firestoreDatabaseId
    ? getFirestore(app, firestoreDatabaseId)
    : getFirestore(app);
  try {
    authInstance = initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    authInstance = getAuth(app);
    void setPersistence(authInstance, indexedDBLocalPersistence).catch(() =>
      setPersistence(authInstance!, browserLocalPersistence).catch(() => {})
    );
  }
}

export const db = dbInstance;
export const auth = authInstance;

export async function ensurePersistentAuthSession(): Promise<void> {
  if (!authInstance) return;
  try {
    await setPersistence(authInstance, indexedDBLocalPersistence);
  } catch {
    try {
      await setPersistence(authInstance, browserLocalPersistence);
    } catch {
      // Ignore if storage is restricted in browser context
    }
  }
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
