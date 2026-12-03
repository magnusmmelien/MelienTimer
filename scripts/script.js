import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";

import {
    getDatabase,
    ref,
    set,
    push,
    get,
    onValue
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyDIfRcUOWY5T86kVrsCy6w0AaTZaXvMKBE",
    authDomain: "melientimer.firebaseapp.com",
    databaseURL: "https://melientimer-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "melientimer",
    storageBucket: "melientimer.firebasestorage.app",
    messagingSenderId: "737444528747",
    appId: "1:737444528747:web:82a4831584fd6df262e72e"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const ACTIVE_REF = ref(db, "activeSession");
const SESSIONS_REF = ref(db, "sessions");

const statusEl = document.getElementById("status");

document.getElementById("onBtn").addEventListener("click", startSession);
document.getElementById("offBtn").addEventListener("click", stopSession);

async function startSession() {

    const snapshot = await get(ACTIVE_REF);

    if (snapshot.exists()) {
        alert("Appliance is already ON.");
        return;
    }

    await set(ACTIVE_REF, {
        start: Date.now()
    });

    statusEl.textContent = "Currently Wearing Appliance";
}

async function stopSession() {

    const snapshot = await get(ACTIVE_REF);

    if (!snapshot.exists()) {
        alert("No active session found.");
        return;
    }

    const startTime = snapshot.val().start;
    const endTime = Date.now();

    const durationMinutes =
        Math.round((endTime - startTime) / 60000);

    const date =
        new Date(startTime)
        .toISOString()
        .split("T")[0];

    await push(SESSIONS_REF, {
        start: startTime,
        end: endTime,
        durationMinutes: durationMinutes,
        date: date
    });

    await set(ACTIVE_REF, null);

    statusEl.textContent = "Currently Off";
}

onValue(ACTIVE_REF, (snapshot) => {

    statusEl.textContent =
        snapshot.exists()
            ? "Currently Wearing Appliance"
            : "Currently Off";

});

onValue(SESSIONS_REF, (snapshot) => {

    const historyEl = document.getElementById("history");

    historyEl.innerHTML = "";

    const sessions = snapshot.val();

    if (!sessions) return;

    const totals = {};

    Object.values(sessions).forEach((session) => {

        if (!totals[session.date]) {
            totals[session.date] = 0;
        }

        totals[session.date] += session.durationMinutes;
    });

    const dates = Object.keys(totals)
        .sort()
        .reverse();

    dates.forEach((date) => {

        const totalMinutes = totals[date];

        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        const div = document.createElement("div");
        div.className = "day";

        div.innerHTML = `
            <strong>${date}</strong><br>
            ${hours}h ${minutes}m
        `;

        historyEl.appendChild(div);
    });

});