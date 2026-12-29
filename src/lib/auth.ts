import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { getAnalytics, isSupported } from 'firebase/analytics';

import originalFirebaseConfig from '../../firebase-applet-config.json';
import { selectFirebaseClientConfig } from './firebaseClientConfig';

// Set both preview variables in the preview build only; never place service-account keys in VITE_*.
const firebaseConfig = selectFirebaseClientConfig(
  originalFirebaseConfig,
  typeof window !== 'undefined' ? import.meta.env?.VITE_FIREBASE_CONFIG_JSON : undefined,
  typeof window !== 'undefined' && import.meta.env?.VITE_REQUIRE_STAGING_FIREBASE === 'true'
);
const app = initializeApp(firebaseConfig);
export let analytics: any = null;
export function startAnalytics(){
  if(typeof window==='undefined'||analytics||localStorage.getItem('cookie_consent')!=='true')return
  isSupported().then((supported) => {
    if (supported) {
      try {
        analytics = getAnalytics(app);
      } catch (err) {
        console.warn('Firebase analytics not initialized:', err);
      }
    }
  }).catch(() => {});
}

startAnalytics();
export const auth = getAuth(app);
export const db = typeof window !== 'undefined' ? getFirestore(app, firebaseConfig.firestoreDatabaseId) : null as any;

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/userinfo.email');
provider.addScope('https://www.googleapis.com/auth/userinfo.profile');

export const googleSignIn = async () => (await signInWithPopup(auth, provider)).user;

export const logout = async () => {
  // Unenroll this device before sign-out so a shared browser does not receive
  // notifications for the previous signed-in account.
  try{
    const reg=typeof navigator!=="undefined"&&"serviceWorker" in navigator?await navigator.serviceWorker.getRegistration("/"):undefined;
    const sub=await reg?.pushManager?.getSubscription();
    if(sub&&auth.currentUser){
      try{await fetch("/api/legal-updates",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+await auth.currentUser.getIdToken()},body:JSON.stringify({action:"pushUnsubscribe",endpoint:sub.endpoint}),signal:AbortSignal.timeout(5000)})}finally{await sub.unsubscribe()}
    }
  }catch{}
  await signOut(auth);
};

export { 
  onAuthStateChanged, 
  type User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile
};
