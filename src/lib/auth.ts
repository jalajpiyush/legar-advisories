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

// iOS Safari (and other browsers that partition third-party storage) break
// Firebase popup/redirect sign-in when authDomain is a different site
// (legal-advisories.firebaseapp.com) than the app: the auth handler loses its
// saved state ("missing initial state"). The Firebase sign-in helper files
// are self-hosted under /__/auth/ on this site (public/__/auth), so on the
// Hostinger domain we point authDomain at the app's own hostname to keep the
// whole flow same-site. Other hosts (localhost/dev) keep the default config.
const SAME_SITE_AUTH_HOST_SUFFIXES = ['.hostingersite.com', '.pages.dev'];
const SAME_SITE_AUTH_HOSTS = ['legaladvisories.in', 'www.legaladvisories.in'];
const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
const isSameSiteAuthDomain =
  SAME_SITE_AUTH_HOSTS.includes(hostname) ||
  SAME_SITE_AUTH_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix));

const app = initializeApp(
  isSameSiteAuthDomain
    ? { ...firebaseConfig, authDomain: hostname }
    : firebaseConfig
);
export let analytics: any = null;
if (typeof window !== 'undefined') {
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

export const auth = getAuth(app);
export const db = typeof window !== 'undefined' ? getFirestore(app, firebaseConfig.firestoreDatabaseId) : null as any;

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/userinfo.email');
provider.addScope('https://www.googleapis.com/auth/userinfo.profile');

export const googleSignIn = async () => {
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error: any) {
    if (
      error?.code === 'auth/popup-closed-by-user' ||
      error?.code === 'auth/popup-blocked' ||
      error?.code === 'auth/cancelled-popup-request'
    ) {
      console.log('Sign in cancelled or popup blocked.');
      alert('Google login window band ho gaya ya browser ne block kar diya. Dobara try karein, ya neeche email aur password se login karein.');
      return null;
    }
    if (error?.code === 'auth/unauthorized-domain') {
      console.error('Unauthorized domain:', error);
      alert(`Please add this app URL to your Firebase Authorized Domains list. Go to Firebase Console -> Authentication -> Settings -> Authorized domains and add: ${window.location.hostname}`);
      return null;
    }
    console.error('Sign in error:', error);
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
