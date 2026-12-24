import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import {getAuth} from 'firebase-admin/auth';

import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase Admin
if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket
  });
}

const firestore = getFirestore(getApps()[0], firebaseConfig.firestoreDatabaseId);
export const adminDb = process.env.NODE_ENV !== "production" && process.env.LOCAL_DISABLE_FIRESTORE === "1"
  ? new Proxy(firestore, { get() { throw new Error("Firestore unavailable in local preview"); } })
  : firestore;
export const adminStorage = getStorage(getApps()[0]).bucket(firebaseConfig.storageBucket);

export const adminAuth = getAuth(getApps()[0]);
