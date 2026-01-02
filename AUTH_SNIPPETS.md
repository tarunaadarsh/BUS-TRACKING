Client-side: Firebase Phone OTP (React web / RN with Firebase JS SDK)

1) Initialize Firebase (web / RN)

import { initializeApp } from 'firebase/app';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';

const firebaseConfig = { /* your config */ };
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Set up reCAPTCHA for web
window.recaptchaVerifier = new RecaptchaVerifier('recaptcha-container', {
  size: 'invisible'
}, auth);

// Request OTP
const sendOtp = async (phone) => {
  const appVerifier = window.recaptchaVerifier;
  const confirmationResult = await signInWithPhoneNumber(auth, phone, appVerifier);
  // Store confirmationResult to verify code
  window.confirmationResult = confirmationResult;
};

// Verify OTP
const verifyOtp = async (code) => {
  const result = await window.confirmationResult.confirm(code);
  const user = result.user;
  // user.uid available
};

Server-side: Set custom claims (Admin and Driver one-time login behavior)
- After first successful login, set custom claim `role` and (for drivers) `assignedBus`:

const admin = require('firebase-admin');
admin.auth().setCustomUserClaims(uid, { role: 'driver', assignedBus: 'BUS-001' });

Notes on one-time login:
- Implement a server endpoint (Cloud Function) that accepts uid and role and sets custom claims only once.
- Client should check `auth.currentUser.getIdTokenResult()` and store `role` in app state.
- When user logs out, custom claims remain; to force re-login, the admin can remove the claim or delete user record.

Security:
- Only set `role` via trusted server (Cloud Function) using Firebase Admin SDK.
- Use `users` Firestore collection to seed user metadata; but rely on custom claims for security rules.
