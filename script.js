
import { initializeApp }
from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";

import {
    getDatabase,
    ref,
    set,
    get,
    push,
    onValue
}
from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
}
from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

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

const auth = getAuth(app);
const db = getDatabase(app);

const provider = new GoogleAuthProvider();

let currentUser = null;

const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");

const userInfo = document.getElementById("userInfo");

const onBtn = document.getElementById("onBtn");
const offBtn = document.getElementById("offBtn");

const statusElement = document.getElementById("status");

loginBtn.addEventListener("click", async () => {

    try {
        await signInWithPopup(auth, provider);
    }
    catch(err) {
        console.error(err);
    }

});

logoutBtn.addEventListener("click", async () => {

    try {
        await signOut(auth);
    }
    catch(err) {
        console.error(err);
    }

});

onAuthStateChanged(auth, async (user) => {

    currentUser = user;

    if (!user) {

        loginBtn.hidden = false;
        logoutBtn.hidden = true;

        onBtn.disabled = true;
        offBtn.disabled = true;

        userInfo.textContent = "Not signed in";

        statusElement.textContent = "Appliance OFF";

        document.getElementById("history").innerHTML = "";

        return;
    }

    loginBtn.hidden = true;
    logoutBtn.hidden = false;

    onBtn.disabled = false;
    offBtn.disabled = false;

    userInfo.textContent =
        `Logged in as ${user.displayName}`;

    updateStatus();

    loadHistory();
});

onBtn.addEventListener("click", startSession);
offBtn.addEventListener("click", stopSession);

async function startSession() {

    if (!currentUser) return;

    const activeRef =
        ref(db,
            `activeSessions/${currentUser.uid}`);

    const existing =
        await get(activeRef);

    if (existing.exists()) {

        alert("Session already active.");
        return;
    }

    await set(activeRef, {
        start: Date.now()
    });

    updateStatus();
}

async function stopSession() {

    if (!currentUser) return;

    const activeRef =
        ref(db,
            `activeSessions/${currentUser.uid}`);

    const snapshot =
        await get(activeRef);

    if (!snapshot.exists()) {

        alert("No active session.");
        return;
    }

    const start =
        snapshot.val().start;

    const end =
        Date.now();

    const pieces =
        splitIntoDays(start, end);

    for (const piece of pieces) {

        const date =
            new Date(piece.start);

        const year =
            String(date.getFullYear());

        const month =
            String(date.getMonth() + 1)
            .padStart(2, "0");

        const day =
            String(date.getDate())
            .padStart(2, "0");

        const path =
            `${currentUser.uid}/${year}/${month}/${day}`;

        const durationMinutes =
            Math.round(
                (piece.end - piece.start)
                / 60000
            );

        await push(
            ref(db, path),
            {
                start: piece.start,
                end: piece.end,
                durationMinutes
            }
        );
    }

    await set(activeRef, null);

    updateStatus();

    loadHistory();
}

function splitIntoDays(startMs, endMs) {

    const result = [];

    let current = startMs;

    while (current < endMs) {

        const date =
            new Date(current);

        const midnight =
            new Date(date);

        midnight.setHours(
            24, 0, 0, 0
        );

        const chunkEnd =
            Math.min(
                midnight.getTime(),
                endMs
            );

        result.push({
            start: current,
            end: chunkEnd
        });

        current = chunkEnd;
    }

    return result;
}

async function updateStatus() {

    if (!currentUser) return;

    const activeRef =
        ref(db,
            `activeSessions/${currentUser.uid}`);

    const snapshot =
        await get(activeRef);

    if (snapshot.exists()) {

        statusElement.textContent =
            "Appliance ON";

        statusElement.classList.remove("off");
        statusElement.classList.add("on");

    } else {

        statusElement.textContent =
            "Appliance OFF";

        statusElement.classList.remove("on");
        statusElement.classList.add("off");
    }
}

async function loadHistory() {

    if (!currentUser) return;

    const userRef =
        ref(db, currentUser.uid);

    const snapshot =
        await get(userRef);

    const history =
        document.getElementById("history");

    history.innerHTML = "";

    if (!snapshot.exists()) return;

    const data =
        snapshot.val();

    const days = [];

    Object.keys(data).forEach(year => {

        Object.keys(data[year]).forEach(month => {

            Object.keys(
                data[year][month]
            ).forEach(day => {

                let total = 0;

                Object.values(
                    data[year][month][day]
                ).forEach(session => {

                    total +=
                      session.durationMinutes;
                });

                days.push({
                    date:
                    `${year}-${month}-${day}`,
                    total
                });
            });
        });
    });

    days.sort((a,b) =>
        b.date.localeCompare(a.date)
    );

    days.forEach(day => {

        const div =
            document.createElement("div");

        div.className = "day";

        const hours =
            Math.floor(day.total / 60);

        const minutes =
            day.total % 60;

        div.innerHTML = `
            <div class="day-date">
                ${day.date}
            </div>

            <div class="day-total">
                ${hours}h ${minutes}m
            </div>
        `;

        history.appendChild(div);
    });
}