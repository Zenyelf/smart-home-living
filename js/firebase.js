import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
const auth = getAuth(app);

// Passwords are handled by Firebase Authentication only. They are never put in
// Firestore. The signed-in session is remembered by the browser.
export const signUpWithEmail = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const signInWithEmail = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const signOutUser = () => signOut(auth);
export const watchAuth = (onUser) => onAuthStateChanged(auth, onUser);

const STATE_DOC_REF = doc(db, 'households', 'rumah-utama');

export async function saveCloudState(state) {
  try {
    await setDoc(STATE_DOC_REF, {
      ...state,
      updatedAt: Date.now()
    });
  } catch (err) {
    console.error('[Firebase] Failed to save state:', err);
  }
}

// Calls onServerState with the server's copy, or null if none exists yet.
// Cached and not-yet-confirmed snapshots are skipped, so an offline start
// never looks like an empty database.
export function subscribeCloudState(onServerState) {
  return onSnapshot(
    STATE_DOC_REF,
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      onServerState(snap.exists() ? snap.data() : null);
    },
    (err) => console.error('[Firebase] Snapshot listener error:', err)
  );
}
