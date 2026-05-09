import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth"; // ✅ ADD THIS

const firebaseConfig = {
  apiKey: "AIzaSyDKKYHepxcToJXMyqvs9R4V34P5hv6M8yI",
  authDomain: "sgms-8ac42.firebaseapp.com",
  projectId: "sgms-8ac42",
  storageBucket: "sgms-8ac42.firebasestorage.app",
  messagingSenderId: "1078434826319",
  appId: "1:1078434826319:web:43cf1a6c563a6f5004423a"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app); // ✅ THIS FIXES YOUR ERROR