import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCPyJvWHQTrÆRIZTTQxaiYAovqm8agHA",
  authDomain: "vale-home-studio.firebaseapp.com",
  projectId: "vale-home-studio",
  storageBucket: "vale-home-studio.firebasestorage.app",
  messagingSenderId: "530524693724",
  appId: "1:530524693724:web:b603278573e72b69dd8019"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);