// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore"; // Kani atong gamiton para sa students record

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

// GI-AYO: Gi-set nato ang 'db' ngadto sa getFirestore aron mosibo sa imong Records.jsx component
export const db = getFirestore(app); 

export default app;