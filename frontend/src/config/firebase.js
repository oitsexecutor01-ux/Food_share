import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyBEhQ3B8fSpaCSO05aqpLccnv69YKMU0oE',
  authDomain: 'food-sharing-31096.firebaseapp.com',
  projectId: 'food-sharing-31096',
  storageBucket: 'food-sharing-31096.firebasestorage.app',
  messagingSenderId: '1041221390479',
  appId: '1:1041221390479:web:1754ae0595e60888dee0fa',
  measurementId: 'G-4D4S2PC7QM',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export let analytics = null;
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      analytics = null;
    });
}
