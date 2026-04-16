import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// PASTE YOUR ACTUAL KEYS FROM FIREBASE CONSOLE HERE
const firebaseConfig = {
  apiKey: "AIzaSyCzNbXiy6c5XII67FRKl-YSQWUo5Q6K9AE",
  authDomain: "meeplan-23b11.firebaseapp.com",
  projectId: "meeplan-23b11",
  storageBucket: "meeplan-23b11.firebasestorage.app",
  messagingSenderId: "1027663441598",
  appId: "1:1027663441598:web:5e45f4f73030c2e64cb8ef",
  measurementId: "G-83BRC3R4X5"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const appId = 'mee-plans-v1';