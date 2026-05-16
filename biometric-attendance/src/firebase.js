// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// I-import ang dugang nga mga serbisyo nga imong kinahanglan:
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database"; // Para sa Realtime Database
import { getFirestore } from "firebase/firestore"; // Para sa Firestore (kung mao ni imong gamiton)

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDZc0tIVqpYBo1n_PmkHkrZR8J4v6-9WtE",
  authDomain: "biometric-attendance-b2864.firebaseapp.com",
  databaseURL: "https://biometric-attendance-b2864-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "biometric-attendance-b2864",
  storageBucket: "biometric-attendance-b2864.firebasestorage.app",
  messagingSenderId: "23201152415",
  appId: "1:23201152415:web:572dae5df91f4a876e51aa",
  measurementId: "G-G5HM91ZY4E"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// I-initialize ang mga serbisyo
export const auth = getAuth(app);
export const db = getDatabase(app); // Realtime Database
export const firestore = getFirestore(app); // Firestore

export default app;