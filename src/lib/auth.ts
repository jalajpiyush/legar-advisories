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

import firebaseConfig from '../../firebase-applet-config.json';

// Same-site authDomain so Google login works on Safari/mobile (helper files
// self-hosted under public/__/auth). Keep in sync with live fix.
const SAME_SITE_AUTH_HOST_SUFFIXES = ['.hostingersite.com', '.pages.dev'];
const SAME_SITE_AUTH_HOSTS = ['legaladvisories.in', 'www.legaladvisories.in'];
const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
const isSameSiteAuthDomain =
  SAME_SITE_AUTH_HOSTS.includes(hostname) ||
  SAME_SITE_AUTH_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix));
const app = initializeApp(
  isSameSiteAuthDomain ? { ...firebaseConfig, authDomain: hostname } : firebaseConfig
);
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

export const googleSignIn = async () => {
  try {
    return (await signInWithPopup(auth, provider)).user;
  } catch (error: any) {
    if (['auth/popup-closed-by-user','auth/popup-blocked','auth/cancelled-popup-request'].includes(error?.code)) {
      alert('Google login window band ho gaya ya browser ne block kar diya. Dobara try karein, ya neeche email aur password se login karein.');
      return null;
    }
    alert(`Login failed: ${error?.message || error}`);
    throw error;
  }
};

export const logout = async () => {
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
