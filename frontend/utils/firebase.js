// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider} from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "taskforceai-d92e1.firebaseapp.com",
  projectId: "taskforceai-d92e1",
  storageBucket: "taskforceai-d92e1.firebasestorage.app",
  messagingSenderId: "5361719489",
  appId: "1:5361719489:web:e5ce1b2b043cbb6f259c40"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig)
export const auth=getAuth(app)
export const googleProvider=new GoogleAuthProvider()