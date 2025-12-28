
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// 使用者提供的 Firebase 配置
const firebaseConfig = {
  apiKey: "AIzaSyADJb7btwFkE0al_7Aufo3K7e768zjMSQM",
  authDomain: "traderlife-journal.firebaseapp.com",
  projectId: "traderlife-journal",
  storageBucket: "traderlife-journal.firebasestorage.app",
  messagingSenderId: "25780930338",
  appId: "1:25780930338:web:7c8d242a0f8031832a877b",
  measurementId: "G-93NK3TFNH4"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// 使用本地持久化以實現「記住我」功能
setPersistence(auth, browserLocalPersistence);
