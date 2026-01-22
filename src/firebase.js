// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCIid1h2YyH0UEO4FdgPASU_apYaZEnSzA",
  authDomain: "dcismtube-4342d.firebaseapp.com",
  projectId: "dcismtube-4342d",
  storageBucket: "dcismtube-4342d.firebasestorage.app",
  messagingSenderId: "142199527505",
  appId: "1:142199527505:web:908352116eb096d1ec4070",
  measurementId: "G-NZGDB7KTFK"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

// Helper functions
export const signInWithGoogle = async () => {
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (err) {
    console.error(err);
  }
};

export const logout = () => signOut(auth);