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
