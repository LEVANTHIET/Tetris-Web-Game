import { auth, db } from '../firebase-config.js';
import { doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs } from 'https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js';

const RANK_META = [
    { className: 'rank-1', label: '1ST' },
    { className: 'rank-2', label: '2ND' },
    { className: 'rank-3', label: '3RD' }
];

const byId = (id) => document.getElementById(id);
const getValue = (id) => { const el = byId(id); return el ? el.value : ''; };
const clearInputs = (ids) => ids.forEach((id) => { const el = byId(id); if (el) el.value = ''; });

function getEmailPrefix(user) {
    return user && user.email ? user.email.split('@')[0] : 'PLAYER';
}

function renderStatusRow(tbody, message, color) {
    tbody.textContent = '';
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 4;
    cell.style.color = color;
    cell.textContent = message;
    row.appendChild(cell);
    tbody.appendChild(row);
}

function buildLeaderboardRow(rank, username, score, time) {
    const row = document.createElement('tr');
    const meta = RANK_META[rank - 1];
    const rankCell = document.createElement('td');
    rankCell.textContent = meta ? meta.label : `${rank}TH`;
    if (meta) rankCell.className = meta.className;
    const nameCell = document.createElement('td');
    nameCell.textContent = username;
    const scoreCell = document.createElement('td');
    scoreCell.style.color = 'var(--neon-cyan)';
    scoreCell.textContent = String(score);
    const timeCell = document.createElement('td');
    timeCell.textContent = String(time);
    row.append(rankCell, nameCell, scoreCell, timeCell);
    return row;
}

function createInitialUserDoc(username, email) {
    return {
        username,
        email,
        EASY_score: 0, EASY_time: 0,
        NORMAL_score: 0, NORMAL_time: 0,
        HARD_score: 0, HARD_time: 0,
        EXTREME_score: 0, EXTREME_time: 0,
        TIME_ATTACK_score: 0, TIME_ATTACK_time: 0
    };
}

function validateSignUpFields(fields) {
    const trimmedName = fields.username.trim();
    if (!trimmedName || !fields.email || !fields.password || !fields.confirmPassword) {
        return 'SYSTEM: Please fill in all details (Username, Email, Password)!';
    }
    if (trimmedName.length > 24) {
        return 'SYSTEM: Username must be at most 24 characters!';
    }
    if (fields.password !== fields.confirmPassword) {
        return 'SYSTEM: Passwords do not match. Please try again!';
    }
    return null;
}

function computeBestRecord(currentScore, currentTime, dbScore, dbTime) {
    if (currentScore > dbScore) return { bestScore: currentScore, bestTime: currentTime, shouldSave: true };
    if (currentScore === dbScore && currentTime > dbTime) {
        return { bestScore: dbScore, bestTime: currentTime, shouldSave: true };
    }
    return { bestScore: dbScore, bestTime: dbTime, shouldSave: false };
}

function applyProfileSnapshot(screens, user, data) {
    const fallbackName = getEmailPrefix(user);
    const displayName = (data.username || fallbackName).toUpperCase();
    screens.setNavAuthText(`PROFILE: ${displayName}`);
    screens.updateProfileUI(data, user.email || '');
}

async function loadAndApplyProfile(screens, user) {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
        applyProfileSnapshot(screens, user, snap.data());
    } else {
        applyProfileSnapshot(screens, user, { email: user.email || '' });
    }
}

async function handleAuthChange(state, user) {
    if (!user) {
        state.loggedIn = false;
        window.isLoggedIn = false;
        state.screens.setNavAuthText('SIGN IN');
        return;
    }
    state.loggedIn = true;
    window.isLoggedIn = true;
    state.screens.setNavAuthText('PROFILE: LOADING...');
    try {
        await loadAndApplyProfile(state.screens, user);
    } catch (error) {
        console.error('Error fetching Profile data:', error);
    }
}

async function refreshProfileData(screens) {
    const user = auth.currentUser;
    if (!user) return;
    try {
        await loadAndApplyProfile(screens, user);
    } catch (error) {
        console.error('Error refreshing Profile data:', error);
    }
}

async function handleSignUp(screens) {
    const fields = {
        username: getValue('registerUsername').trim(),
        email: getValue('registerEmail').trim(),
        password: getValue('registerPassword'),
        confirmPassword: getValue('registerConfirmPassword')
    };
    const errorMsg = validateSignUpFields(fields);
    if (errorMsg) {
        screens.showError(errorMsg);
        if (fields.password !== fields.confirmPassword) clearInputs(['registerConfirmPassword']);
        return;
    }
    try {
        const cred = await createUserWithEmailAndPassword(auth, fields.email, fields.password);
        const initialDoc = createInitialUserDoc(fields.username, fields.email);
        await setDoc(doc(db, 'users', cred.user.uid), initialDoc);
        applyProfileSnapshot(screens, cred.user, initialDoc);
        screens.showIntroScreen();
        clearInputs(['registerUsername', 'registerEmail', 'registerPassword', 'registerConfirmPassword']);
        screens.resetAuthPanels();
    } catch (error) {
        screens.showError(`SYSTEM ERROR: ${error.message}`);
    }
}

async function handleSignIn(screens) {
    const email = getValue('loginEmail');
    const password = getValue('loginPassword');
    if (!email || !password) {
        screens.showError('SYSTEM: Please enter your Email and Password to login!');
        return;
    }
    try {
        await signInWithEmailAndPassword(auth, email, password);
        screens.showIntroScreen();
    } catch (error) {
        screens.showError(`LOGIN ERROR: ${error.message}`);
    }
}

async function handleForgotPassword(screens) {
    const email = getValue('loginEmail');
    if (!email) {
        screens.showError('SYSTEM: Please enter your Email in the box above before clicking Forgot Password!');
        return;
    }
    try {
        await sendPasswordResetEmail(auth, email);
        screens.showError('SUCCESS: A password reset link has been sent to your email!');
    } catch (error) {
        screens.showError(`EMAIL ERROR: ${error.message}`);
    }
}

async function performSignOut(screens) {
    try {
        await signOut(auth);
        screens.hideProfileModal();
        screens.showError('SYSTEM: Successfully signed out!');
        screens.showIntroScreen();
    } catch (error) {
        screens.showError(`SIGNOUT ERROR: ${error.message}`);
    }
}

async function performPasswordReset(screens) {
    const user = auth.currentUser;
    if (!user || !user.email) return;
    try {
        await sendPasswordResetEmail(auth, user.email);
        screens.showError(`SUCCESS: A password reset link has been sent to your email: ${user.email}`);
    } catch (error) {
        screens.showError(`EMAIL ERROR: ${error.message}`);
    }
}

async function fetchBestScore(screens, mode) {
    const user = auth.currentUser;
    if (!user) return;
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) return;
    screens.updateBestScore(snap.data()[`${mode || 'NORMAL'}_score`] || 0);
}

async function saveBestScore(screens, mode, currentScore, currentTime) {
    const user = auth.currentUser;
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    try {
        const snap = await getDoc(userRef);
        const scoreField = `${mode || 'NORMAL'}_score`;
        const timeField = `${mode || 'NORMAL'}_time`;
        const data = snap.exists() ? snap.data() : {};
        const result = computeBestRecord(currentScore, currentTime, data[scoreField] || 0, data[timeField] || 0);
        if (result.shouldSave || !snap.exists()) {
            await setDoc(userRef, { [scoreField]: result.bestScore, [timeField]: result.bestTime }, { merge: true });
        }
        screens.updateBestScore(result.bestScore);
    } catch (error) {
        screens.showError(`Lỗi hệ thống lưu điểm: ${error.message}`);
    }
}

function appendLeaderboardRows(tbody, snapshot, scoreField, timeField) {
    tbody.textContent = '';
    let rank = 1;
    snapshot.forEach((entry) => {
        const data = entry.data();
        const score = data[scoreField] || 0;
        if (score === 0) return;
        const name = (data.username || 'UNKNOWN').toUpperCase();
        tbody.appendChild(buildLeaderboardRow(rank, name, score, data[timeField] || 0));
        rank++;
    });
    return rank - 1;
}

async function fetchLeaderboard(screens, mode) {
    const tbody = screens.getLeaderboardBody();
    if (!tbody) return;
    renderStatusRow(tbody, 'Đang tải dữ liệu từ trạm vũ trụ...', 'var(--neon-cyan)');
    try {
        const scoreField = `${mode}_score`;
        const timeField = `${mode}_time`;
        const q = query(collection(db, 'users'), orderBy(scoreField, 'desc'), limit(10));
        const snapshot = await getDocs(q);
        const count = appendLeaderboardRows(tbody, snapshot, scoreField, timeField);
        if (count === 0) renderStatusRow(tbody, 'Chưa có kỷ lục nào được ghi nhận ở chế độ này!', '#666');
    } catch (error) {
        const isDenied = error && error.code === 'permission-denied';
        const message = isDenied
            ? 'Cần đăng nhập hoặc triển khai firestore.rules để xem bảng xếp hạng!'
            : 'Lỗi kết nối máy chủ!';
        console.error('Lỗi tải Leaderboard: ', error);
        renderStatusRow(tbody, message, 'var(--neon-red)');
    }
}

export function createFirebaseService(screens) {
    const state = { screens, loggedIn: false };
    return {
        init: () => {
            window.isLoggedIn = false;
            onAuthStateChanged(auth, (user) => handleAuthChange(state, user));
            const bindings = [
                ['btnSignUp', () => handleSignUp(screens)],
                ['btnSignIn', () => handleSignIn(screens)],
                ['btnForgotPassword', () => handleForgotPassword(screens)]
            ];
            bindings.forEach(([id, fn]) => { const el = byId(id); if (el) el.addEventListener('click', fn); });
        },
        isLoggedIn: () => state.loggedIn,
        refreshProfile: () => refreshProfileData(screens),
        loadBestScore: (mode) => fetchBestScore(screens, mode),
        updateBestScore: (mode, score, time) => saveBestScore(screens, mode, score, time),
        loadLeaderboard: (mode) => fetchLeaderboard(screens, mode),
        signOutUser: () => performSignOut(screens),
        resetUserPassword: () => performPasswordReset(screens)
    };
}
