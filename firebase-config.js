import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBEp2bfufgsrgLhlXLq1n2T_2ocbK_fr9o",
  authDomain: "tetris-web-game-cf7ef.firebaseapp.com",
  projectId: "tetris-web-game-cf7ef",
  storageBucket: "tetris-web-game-cf7ef.firebasestorage.app",
  messagingSenderId: "1043781287770",
  appId: "1:1043781287770:web:7755111aa432b150ce7d63"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);