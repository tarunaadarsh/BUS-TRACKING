// firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDOKf1eE5RkTxrv2GUnYjryHM5QpZY05U8",
  authDomain: "login-authentication-e37d3.firebaseapp.com",
  projectId: "login-authentication-e37d3",
  storageBucket: "login-authentication-e37d3.firebasestorage.app",
  messagingSenderId: "95292772992",
  appId: "1:95292772992:web:b8913a3faaf32794098c65",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
