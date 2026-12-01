import { getApp, getApps, initializeApp } from "firebase/app";
import {
    GoogleAuthProvider,
    getAuth,
    linkWithPopup,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut,
} from "firebase/auth";
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getFirestore,
    onSnapshot,
    orderBy,
    query,
    runTransaction,
    serverTimestamp,
    updateDoc,
} from "firebase/firestore";

const ADMIN_EMAIL = "testing856856@gmail.com";
const ALLOWED_EMAIL_DOMAINS = ["gmail.com", "student.tenby.edu.my"];
const PROJECT_CATEGORIES = ["web", "app", "game"];
const STARTER_PROJECT = {
    name: "Math Solver++",
    description:
        "A versatile math toolkit for arithmetic, algebra, geometry, statistics, and graphing, with a handy unit converter.",
    link: "https://math-solver-e6ns.onrender.com/",
    image: "",
    icon: "➗",
    category: "web",
};
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyAHAOE0vZdmReO2RBKTctXDYtI1xG-RO6M",
    authDomain: "my-project-hub-d6571.firebaseapp.com",
    projectId: "my-project-hub-d6571",
    storageBucket: "my-project-hub-d6571.firebasestorage.app",
    messagingSenderId: "94075525139",
    appId: "1:94075525139:web:f762c2b2577629f6cdc7e6",
};
const CATEGORIES = {
    web: {
        title: "Web",
    },
    app: {
        title: "Apps",
    },
    game: {
        title: "Games",
    },
};
const CODING_ICONS = [
    { name: "HTML", image: "./image/html.png" },
    { name: "CSS", image: "./image/css.png" },
    { name: "Java", image: "./image/java.png" },
    { name: "JavaScript", image: "./image/javascript.jpeg" },
    { name: "Python", image: "./image/python.png" },
    { name: "Godot", image: "./image/Godot.webp" },
];
const PLANETS = [
    {
        id: "html",
        name: "HTML",
        glyph: "5",
        color: "#e96b4a",
        description:
            "The structure of the web. HTML gives a page its headings, buttons, images, forms, and all the pieces browsers arrange into a website.",
    },
    {
        id: "css",
        name: "CSS",
        glyph: "#",
        color: "#6187df",
        description:
            "The style and layout of the web. CSS chooses the colors, typography, spacing, responsive layout, and motion that make a page feel alive.",
    },
    {
        id: "python",
        name: "Python",
        glyph: "Py",
        color: "#57a3b8",
        description:
            "A readable, flexible language used for automation, backend services, data, scientific and math work, and lots of AI tooling.",
    },
    {
        id: "godot",
        name: "Godot",
        glyph: "G",
        color: "#5989d9",
        description:
            "A friendly, open-source game engine for making 2D and 3D games, with a visual editor and a lightweight scripting language.",
    },
    {
        id: "javascript",
        name: "JavaScript",
        glyph: "JS",
        color: "#d8aa3b",
        description:
            "The interaction layer of the web. JavaScript responds to clicks, updates pages, talks to services, and also runs on servers.",
    },
    {
        id: "java",
        name: "Java",
        glyph: "J",
        color: "#d27e54",
        description:
            "A general-purpose language that runs on a Java virtual machine and is widely used in backend systems, business software, and Android apps.",
    },
    {
        id: "cpp",
        name: "C++",
        glyph: "C++",
        color: "#7277c8",
        description:
            "A fast systems and application language used in game engines, graphics, simulations, and software where fine-grained control matters.",
    },
];
const APPS = [
    { name: "WhatsApp", mark: "W", color: "#22b66e", url: "https://www.whatsapp.com/" },
    { name: "Instagram", mark: "◎", color: "#d64c83", url: "https://www.instagram.com/" },
    { name: "Facebook", mark: "f", color: "#3478e5", url: "https://www.facebook.com/" },
    { name: "ChatGPT", mark: "✳", color: "#18a483", url: "https://chatgpt.com/" },
    { name: "Gemini", mark: "✦", color: "#6d74d8", url: "https://gemini.google.com/" },
    { name: "Safari", mark: "◉", color: "#4b8fdf", url: "https://www.apple.com/safari/" },
    { name: "Gmail", mark: "M", color: "#df6557", url: "https://mail.google.com/" },
    { name: "Google", mark: "G", color: "#4885ed", url: "https://www.google.com/" },
    { name: "Translate", mark: "文", color: "#5386de", url: "https://translate.google.com/" },
    { name: "YouTube", mark: "▶", color: "#eb3939", url: "https://www.youtube.com/" },
    { name: "Spotify", mark: "♫", color: "#26a86a", url: "https://open.spotify.com/" },
    { name: "Teams", mark: "T", color: "#6665c9", url: "https://www.microsoft.com/microsoft-teams/" },
    { name: "Edge", mark: "e", color: "#2a9fa1", url: "https://www.microsoft.com/edge/" },
    { name: "Grab", mark: "G", color: "#28a878", url: "https://www.grab.com/" },
    { name: "foodpanda", mark: "p", color: "#d34d90", url: "https://www.foodpanda.com/" },
    { name: "Waze", mark: "W", color: "#49a9d2", url: "https://www.waze.com/" },
    { name: "Google Maps", mark: "⌖", color: "#4d9c77", url: "https://maps.google.com/" },
];
const ANIMALS = [
    { name: "Chicken", emoji: "🐔", habitat: "GREEN MEADOW", caption: "Chicken · running through the grass", className: "habitat-grass" },
    { name: "Penguin", emoji: "🐧", habitat: "ICY SHORE", caption: "Penguin · waddling over the ice", className: "habitat-ice" },
    { name: "Camel", emoji: "🐪", habitat: "GOLDEN DESERT", caption: "Camel · crossing the warm dunes", className: "habitat-desert" },
    { name: "Fish", emoji: "🐠", habitat: "UNDERWATER", caption: "Fish · swimming through the sea", className: "habitat-water" },
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const authGate = $("#auth-gate");
const hubShell = $("#hub-shell");
const authDialog = $("#auth-dialog");
const projectDialog = $("#project-dialog");
const catchGameDialog = $("#catch-game-dialog");
const catchGameArena = $("#catch-game-arena");
const catchGameItemsLayer = $("#catch-game-items");
const gameCatcher = $("#game-catcher");
const catchGameScoreLabel = $("#catch-game-score");
const catchGameStatus = $("#catch-game-status");
const gateStatus = $("#gate-status");
const authError = $("#auth-error");
const linkStatus = $("#link-status");
const connectionNote = $("#connection-note");
const toast = $("#toast");
const projectGrid = $("#project-grid");
const emptyState = $("#empty-state");
const projectForm = $("#project-form");
const imageFileInput = $("#project-image-file");
let firebaseServices = null;
let currentUser = null;
let authMode = "signin";
let currentProjects = [];
let currentCategory = "web";
let editingProject = null;
let lockedProjectCategory = false;
let uploadedImage = "";
let nextGateMessage = "";
let toastTimer = 0;
let projectListener = null;
let catchGameFrame = 0;
let catchGameStartTimer = 0;
let catchGameScoreValue = 0;
let catchGamePeakScore = 0;
let catchGameItems = [];
let catchGameX = 0;
let catchGameLastFrame = 0;
let catchGameSpawnElapsed = 0;
let catchGameSpawnDelay = 800;
let catchGameActive = false;

function friendlyAuthError(error) {
    const messages = {
        "auth/account-exists-with-different-credential":
            "This Google account already has an older email/password account. Use the account-linking section first.",
        "auth/credential-already-in-use":
            "That Google account is already linked to another Project Hub account.",
        "auth/email-already-in-use":
            "That email already has an account. Link the existing account to Google first.",
        "auth/invalid-credential":
            "The email or password for the old account is incorrect.",
        "auth/operation-not-allowed":
            "Enable Google sign-in in Firebase Authentication settings.",
        "auth/unauthorized-domain":
            "This website domain is not authorized for Firebase sign-in. Add it under Firebase Authentication → Settings → Authorized domains.",
        "auth/too-many-requests": "Too many attempts. Please wait a while and try again.",
        "auth/network-request-failed": "Network error. Check your connection and try again.",
        "auth/user-disabled": "This account has been disabled.",
        "auth/provider-already-linked":
            "This account is already linked to Google. Use Continue with Google.",
        "permission-denied":
            "Firestore denied access. Publish the current Firestore rules, then try again.",
    };
    return messages[error?.code] || error?.message || "Authentication failed.";
}

function getServices() {
    if (!firebaseServices) {
        const app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
        firebaseServices = { auth: getAuth(app), db: getFirestore(app) };
    }
    return firebaseServices;
}

function isAdmin(user) {
    return Boolean(
        user &&
            user.email?.toLowerCase() === ADMIN_EMAIL &&
            user.emailVerified &&
            user.providerData?.some((provider) => provider.providerId === "google.com"),
    );
}

function isAllowedEmail(email) {
    const normalizedEmail = String(email || "").toLowerCase();
    return ALLOWED_EMAIL_DOMAINS.some((domain) =>
        normalizedEmail.endsWith(`@${domain}`),
    );
}

function normalizeCategory(category) {
    return PROJECT_CATEGORIES.includes(category) ? category : "web";
}

function safeHttpUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
        return "";
    }
}

function safeImageUrl(value) {
    if (!value) return "";
    if (
        /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(value) &&
        value.length <= 500000
    ) {
        return value;
    }
    try {
        const url = new URL(value, window.location.href);
        return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
        return "";
    }
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3600);
}

function showStatus(element, message) {
    element.textContent = message;
    element.hidden = !message;
}

function openAuthDialog() {
    authMode = "signin";
    $("#auth-title").innerHTML = 'Welcome back<span class="heading-period">.</span>';
    $(".dialog-intro", authDialog).textContent =
        "Continue with Google to sign in to your project collection.";
    $("#google-button-label").textContent = "Continue with Google";
    showStatus(authError, "");
    showStatus(linkStatus, "");
    if (!authDialog.open) authDialog.showModal();
}

function openSignupDialog() {
    authMode = "signup";
    $("#auth-title").innerHTML = 'Create your account<span class="heading-period">.</span>';
    $(".dialog-intro", authDialog).textContent =
        "Your first Google sign-in creates your account. If you already have one, use the same Google account to sign in.";
    $("#google-button-label").textContent = "Create account with Google";
    showStatus(authError, "");
    showStatus(linkStatus, "");
    if (!authDialog.open) authDialog.showModal();
}

function closeDialog(dialog) {
    if (dialog.open) dialog.close();
}

function setSignedIn(user) {
    currentUser = user;
    authGate.hidden = Boolean(user);
    hubShell.hidden = !user;
    $("#account-label").textContent = user
        ? `${user.displayName || user.email}${isAdmin(user) ? " · admin" : " · view only"}`
        : "";
    $("#add-project").hidden = !isAdmin(user);
    $("#empty-add-project").hidden = !isAdmin(user);
    if (user) {
        closeDialog(authDialog);
        connectionNote.textContent = "Loading projects for your account…";
        const category = window.location.hash.slice(1);
        if (CATEGORIES[category]) openCategory(category, false);
    }
}

async function rejectUser(message) {
    const { auth } = getServices();
    nextGateMessage = message;
    try {
        await signOut(auth);
    } catch (error) {
        console.error("Could not sign out restricted account:", error);
        message = `${message} Sign out failed: ${friendlyAuthError(error)}`;
    }
    currentUser = null;
    setSignedIn(null);
    gateStatus.textContent = message;
}

async function initializeStarterProject(user) {
    if (!isAdmin(user)) return;
    const { db } = getServices();
    const markerRef = doc(db, "siteMeta", "starter-project");
    const starterRef = doc(db, "projects", "math-solver-plus");
    try {
        await runTransaction(db, async (transaction) => {
            const [marker, existingProject] = await Promise.all([
                transaction.get(markerRef),
                transaction.get(starterRef),
            ]);
            if (marker.exists()) return;
            if (!existingProject.exists()) {
                transaction.set(starterRef, {
                    ...STARTER_PROJECT,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                });
            }
            transaction.set(markerRef, { initializedAt: serverTimestamp() });
        });
    } catch (error) {
        console.error("Could not initialize the starter project:", error);
        showToast("Could not initialize Math Solver++. Check that the latest Firestore rules are published.");
    }
}

function listenToProjects() {
    const { db } = getServices();
    projectListener?.();
    currentProjects = [];
    renderProjects();
    connectionNote.classList.remove("connection-error");
    connectionNote.textContent = "Loading projects for your account…";
    projectListener = onSnapshot(
        query(collection(db, "projects"), orderBy("createdAt", "desc")),
        (snapshot) => {
            currentProjects = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
            renderProjects();
            connectionNote.classList.remove("connection-error");
            connectionNote.textContent = "You are signed in. Only the admin account can manage projects.";
        },
        (error) => {
            console.error("Could not load projects from Firestore:", error);
            currentProjects = [];
            renderProjects();
            connectionNote.classList.add("connection-error");
            connectionNote.textContent =
                "Could not load the project collection. Check the latest Firestore rules and your network connection.";
        },
    );
}

function initializeFirebase() {
    try {
        const { auth } = getServices();
        onAuthStateChanged(auth, async (user) => {
            projectListener?.();
            projectListener = null;
            if (!user) {
                setSignedIn(null);
                gateStatus.textContent =
                    nextGateMessage || "Continue with Google to view the project collection.";
                nextGateMessage = "";
                return;
            }
            const email = String(user.email || "").toLowerCase();
            if (!isAllowedEmail(email)) {
                await rejectUser(
                    "Use a personal Gmail account or a verified @student.tenby.edu.my school account.",
                );
                return;
            }
            if (!user.providerData.some((item) => item.providerId === "google.com")) {
                currentUser = null;
                setSignedIn(null);
                gateStatus.textContent =
                    "This is an older email/password account. Open sign in and use “Link an existing account” to connect Google.";
                return;
            }
            if (!user.emailVerified) {
                await rejectUser("Google could not confirm this email address. Try another allowed Google account.");
                return;
            }
            currentUser = user;
            setSignedIn(user);
            await initializeStarterProject(user);
            if (auth.currentUser?.uid === user.uid) listenToProjects();
        });
    } catch (error) {
        console.error("Firebase could not be initialized:", error);
        gateStatus.textContent =
            "Firebase could not be initialized. Check the connection and Firebase app configuration.";
    }
}

async function handleGoogleSignIn() {
    const button = $("#google-signin");
    const label = $("#google-button-label");
    button.disabled = true;
    label.textContent = "Opening Google…";
    showStatus(authError, "");
    try {
        const { auth } = getServices();
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await signInWithPopup(auth, provider);
        showToast("Google sign-in successful. Loading your projects…");
    } catch (error) {
        console.error("Google sign-in failed:", error);
        showStatus(authError, friendlyAuthError(error));
    } finally {
        button.disabled = false;
        label.textContent =
            authMode === "signup" ? "Create account with Google" : "Continue with Google";
    }
}

async function handleLinkExisting() {
    const email = $("#link-email").value.trim().toLowerCase();
    const password = $("#link-password").value;
    showStatus(linkStatus, "");
    showStatus(authError, "");
    if (!isAllowedEmail(email)) {
        showStatus(
            linkStatus,
            "Use the personal Gmail or @student.tenby.edu.my email attached to your old Project Hub account.",
        );
        return;
    }
    if (!password) {
        showStatus(linkStatus, "Enter the password for your existing account.");
        return;
    }
    const button = $("#link-google");
    button.disabled = true;
    button.textContent = "Connecting…";
    try {
        const { auth } = getServices();
        const credential = await signInWithEmailAndPassword(auth, email, password);
        if (credential.user.email?.toLowerCase() !== email) {
            throw new Error("The signed-in account does not match the email address entered.");
        }
        if (credential.user.providerData.some((item) => item.providerId === "google.com")) {
            await signOut(auth);
            showStatus(linkStatus, "Google is already linked. Use Continue with Google instead.");
            return;
        }
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await linkWithPopup(credential.user, provider);
        await signOut(auth);
        showStatus(linkStatus, "Google linked successfully. Now choose Continue with Google to sign in.");
    } catch (error) {
        console.error("Could not link existing account:", error);
        showStatus(linkStatus, friendlyAuthError(error));
    } finally {
        button.disabled = false;
        button.textContent = "Link Google to existing account";
    }
}

function openCategory(category, updateHistory = true) {
    if (!CATEGORIES[category]) return;
    currentCategory = category;
    $("#playgrounds").hidden = true;
    const detail = $("#category-detail");
    detail.hidden = false;
    $("#detail-title").textContent = CATEGORIES[category].title;
    $("#projects-heading").textContent = "Projects";
    if (updateHistory) history.pushState({ category }, "", `#${category}`);
    renderProjects();
    window.scrollTo({ top: 0, behavior: "auto" });
}

function showPlaygrounds(updateHistory = true) {
    $("#category-detail").hidden = true;
    $("#playgrounds").hidden = false;
    if (updateHistory) history.pushState({ category: null }, "", "#playgrounds");
    window.scrollTo({ top: 0, behavior: "auto" });
}

function goHome(updateHistory = true) {
    showPlaygrounds(updateHistory);
}

function refreshCounts() {
    const counts = { web: 0, app: 0, game: 0 };
    currentProjects.forEach((project) => {
        counts[normalizeCategory(project.category)] += 1;
    });
    $$("[data-count]").forEach((element) => {
        const count = counts[element.dataset.count] || 0;
        element.textContent = `${count} ${count === 1 ? "project" : "projects"}`;
    });
    const total = currentProjects.length;
    $("#project-count").textContent = `${total} ${total === 1 ? "project" : "projects"}`;
    $("#detail-count").textContent = `${counts[currentCategory]} ${counts[currentCategory] === 1 ? "project" : "projects"}`;
}

function safeText(value, fallback = "") {
    return typeof value === "string" ? value : fallback;
}

function makeProjectCard(project, index) {
    const article = document.createElement("article");
    article.className = "project-card";
    const link = document.createElement("a");
    link.className = "project-card-link";
    link.href = safeHttpUrl(project.link) || "#";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `Open ${safeText(project.name, "project")} in a new tab`);
    const visual = document.createElement("div");
    visual.className = "project-visual";
    const number = document.createElement("span");
    number.className = "project-number";
    number.textContent = `PROJECT ${String(index + 1).padStart(2, "0")}`;
    visual.append(number);
    const imageUrl = safeImageUrl(project.image);
    if (imageUrl) {
        const image = document.createElement("img");
        image.src = imageUrl;
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => image.remove(), { once: true });
        visual.append(image);
    } else {
        const icon = document.createElement("span");
        icon.className = "project-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = safeText(project.icon, "✦") || "✦";
        visual.append(icon);
    }
    const arrow = document.createElement("span");
    arrow.className = "project-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    visual.append(arrow);
    const content = document.createElement("div");
    content.className = "project-content";
    const heading = document.createElement("h4");
    heading.textContent = safeText(project.name, "Untitled project");
    const description = document.createElement("p");
    description.textContent = safeText(project.description, "");
    content.append(heading, description);
    link.append(visual, content);
    article.append(link);
    if (isAdmin(currentUser)) {
        const actions = document.createElement("div");
        actions.className = "card-actions";
        const edit = document.createElement("button");
        edit.className = "card-action";
        edit.type = "button";
        edit.textContent = "Edit";
        edit.addEventListener("click", () => openProjectDialog(project));
        const remove = document.createElement("button");
        remove.className = "card-action";
        remove.type = "button";
        remove.textContent = "Remove";
        remove.addEventListener("click", () => removeProject(project));
        actions.append(edit, remove);
        article.append(actions);
    }
    return article;
}

function renderProjects() {
    refreshCounts();
    projectGrid.replaceChildren();
    const visibleProjects = currentProjects.filter(
        (project) => normalizeCategory(project.category) === currentCategory,
    );
    emptyState.hidden = visibleProjects.length > 0;
    projectGrid.hidden = visibleProjects.length === 0;
    visibleProjects.forEach((project, index) => {
        const card = makeProjectCard(project, index);
        card.classList.add("is-visible");
        projectGrid.append(card);
    });
    $("#empty-add-project").hidden = !isAdmin(currentUser);
}

function openProjectDialog(project = null) {
    if (!isAdmin(currentUser)) {
        showToast(`Admin access is limited to ${ADMIN_EMAIL}.`);
        return;
    }
    editingProject = project;
    lockedProjectCategory = !project && Boolean($("#category-detail").hidden === false);
    uploadedImage = project?.image?.startsWith("data:image/") ? project.image : "";
    $("#project-dialog-title").innerHTML = `${project ? "Edit" : "Add"} a project<span class="heading-period">.</span>`;
    $("#project-name").value = project?.name || "";
    $("#project-description").value = project?.description || "";
    $("#project-category").value = project ? normalizeCategory(project.category) : currentCategory;
    $("#project-category").disabled = lockedProjectCategory && !project;
    $("#project-link").value = project?.link || "";
    $("#project-image").value = project?.image?.startsWith("data:image/") ? "" : project?.image || "";
    $("#project-icon").value = project?.icon || "✦";
    $("#project-error").hidden = true;
    $("#save-project").disabled = false;
    $("#save-project").innerHTML = `${project ? "Save changes" : "Add project"} <span>↗</span>`;
    imageFileInput.value = "";
    $("#image-status").textContent = project?.image
        ? "Current project image. Upload another image or clear it."
        : "Or choose a picture from your device.";
    updateImagePreview();
    if (!projectDialog.open) projectDialog.showModal();
    $("#project-name").focus();
}

function updateImagePreview() {
    const imageValue = uploadedImage || safeImageUrl($("#project-image").value.trim());
    const preview = $("#image-preview");
    if (!imageValue) {
        preview.hidden = true;
        $("#clear-image").hidden = true;
        $("#image-preview-img").removeAttribute("src");
        return;
    }
    $("#image-preview-img").src = imageValue;
    preview.hidden = false;
    $("#clear-image").hidden = false;
}

function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener("load", () => resolve(String(reader.result)));
        reader.addEventListener("error", () =>
            reject(reader.error || new Error("Could not read the compressed image.")),
        );
        reader.readAsDataURL(blob);
    });
}

async function compressImage(file) {
    if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
    if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image smaller than 8 MB.");
    const bitmap = await createImageBitmap(file);
    try {
        for (const maxEdge of [512, 384, 256]) {
            const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            const context = canvas.getContext("2d");
            if (!context) throw new Error("Image processing is unavailable in this browser.");
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.8));
            if (blob && blob.size <= 360000) {
                return {
                    data: await blobToDataUrl(blob),
                    width: canvas.width,
                    height: canvas.height,
                };
            }
        }
    } finally {
        bitmap.close();
    }
    throw new Error("This image is still too large after compression. Try a simpler or smaller image.");
}

async function handleImageUpload() {
    const file = imageFileInput.files?.[0];
    if (!file) return;
    $("#project-error").hidden = true;
    $("#image-status").textContent = "Optimizing image…";
    try {
        const compressed = await compressImage(file);
        uploadedImage = compressed.data;
        $("#project-image").value = "";
        $("#image-status").textContent =
            `${file.name} · optimized to ${compressed.width} × ${compressed.height}px`;
        updateImagePreview();
    } catch (error) {
        uploadedImage = "";
        imageFileInput.value = "";
        $("#image-status").textContent = "Choose a JPG, PNG, GIF, or WebP image.";
        showStatus($("#project-error"), error.message || "Could not process this image.");
    }
}

async function saveProject(event) {
    event.preventDefault();
    const errorElement = $("#project-error");
    showStatus(errorElement, "");
    const name = $("#project-name").value.trim();
    const description = $("#project-description").value.trim();
    const category = $("#project-category").value;
    const link = safeHttpUrl($("#project-link").value.trim());
    const imageInput = $("#project-image").value.trim();
    const imageUrl = imageInput ? safeImageUrl(imageInput) : "";
    const image = uploadedImage || imageUrl || "";
    if (!name || !description) {
        showStatus(errorElement, "Please enter a project name and description.");
        return;
    }
    if (!link) {
        showStatus(errorElement, "Enter a valid project URL beginning with http:// or https://.");
        return;
    }
    if (imageInput && !imageUrl) {
        showStatus(errorElement, "Enter a valid image URL or a relative image path such as image.png.");
        return;
    }
    if (image.length > 500000) {
        showStatus(errorElement, "This image is too large to save. Choose a smaller image.");
        return;
    }
    const { auth, db } = getServices();
    if (!isAdmin(auth.currentUser)) {
        showStatus(errorElement, `Sign in with the verified ${ADMIN_EMAIL} account before saving.`);
        return;
    }
    const data = {
        name,
        description,
        category: lockedProjectCategory && !editingProject ? currentCategory : category,
        link,
        image,
        icon: $("#project-icon").value.trim() || "✦",
        updatedAt: serverTimestamp(),
    };
    const saveButton = $("#save-project");
    saveButton.disabled = true;
    saveButton.textContent = "Saving…";
    try {
        if (editingProject?.id) {
            await updateDoc(doc(db, "projects", editingProject.id), data);
            showToast(image ? "Project updated with its image." : "Project updated.");
        } else {
            await addDoc(collection(db, "projects"), { ...data, createdAt: serverTimestamp() });
            showToast(image ? "Project added with its image." : "Project added.");
        }
        closeDialog(projectDialog);
    } catch (error) {
        console.error("Could not save project:", error);
        showStatus(
            errorElement,
            error.code === "permission-denied"
                ? "Firebase denied this change. Check that the admin email is verified and the latest Firestore rules are published."
                : error.message || "Could not save this project.",
        );
    } finally {
        saveButton.disabled = false;
        saveButton.innerHTML = `${editingProject ? "Save changes" : "Add project"} <span>↗</span>`;
    }
}

async function removeProject(project) {
    if (!isAdmin(currentUser) || !project?.id) return;
    if (!window.confirm(`Remove "${safeText(project.name, "this project")}" from your projects?`)) return;
    try {
        const { db } = getServices();
        await deleteDoc(doc(db, "projects", project.id));
        showToast("Project removed.");
    } catch (error) {
        console.error("Could not remove project:", error);
        showToast(`Could not remove project: ${friendlyAuthError(error)}`);
    }
}

function setupPlanets() {
    const colors = PLANETS.map((planet) => planet.color);
    PLANETS.forEach((planet, index) => {
        const button = document.createElement("button");
        button.className = "planet";
        button.type = "button";
        button.dataset.planet = planet.id;
        button.style.setProperty("--planet-color", colors[index]);
        button.setAttribute("aria-label", `${planet.name}: ${planet.description}`);
        const symbol = document.createElement("span");
        symbol.className = "planet-symbol";
        const glyph = document.createElement("strong");
        glyph.textContent = planet.glyph;
        const name = document.createElement("small");
        name.textContent = planet.name;
        symbol.append(glyph, name);
        button.append(symbol);
        button.addEventListener("click", () => selectPlanet(planet.id));
        planetLayer.append(button);
    });
    selectPlanet("computer");
    if (!reducedMotion) orbitFrame = requestAnimationFrame(animatePlanets);
    const system = $("#solar-system");
    system.addEventListener("pointerdown", (event) => {
        if (event.target.closest(".planet")) return;
        orbitPointer = { x: event.clientX, id: event.pointerId };
        system.setPointerCapture(event.pointerId);
    });
    system.addEventListener("pointermove", (event) => {
        if (!orbitPointer || event.pointerId !== orbitPointer.id) return;
        orbitOffset += (event.clientX - orbitPointer.x) * 0.009;
        orbitPointer.x = event.clientX;
    });
    const stopDrag = () => { orbitPointer = null; };
    system.addEventListener("pointerup", stopDrag);
    system.addEventListener("pointercancel", stopDrag);
}

function selectPlanet(id) {
    selectedPlanet = id;
    const planet = PLANETS.find((item) => item.id === id);
    $("#planet-name").textContent = planet?.name || "The computer";
    $("#planet-description").textContent =
        planet?.description ||
        "The center of this little universe. Hardware reads instructions as bits — 1s and 0s — and gives every language a place to run.";
    $$(".planet").forEach((button) => {
        const selected = button.dataset.planet === id;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

function animatePlanets(timestamp) {
    const system = $("#solar-system");
    if (!system || system.offsetWidth === 0) {
        orbitFrame = requestAnimationFrame(animatePlanets);
        return;
    }
    const width = system.clientWidth;
    const height = system.clientHeight;
    const orbitSizes = [
        [0.13, 0.09], [0.18, 0.125], [0.23, 0.16], [0.28, 0.195],
        [0.33, 0.23], [0.38, 0.265], [0.435, 0.3],
    ];
    $$(".planet").forEach((node, index) => {
        const [rx, ry] = orbitSizes[index];
        const speed = 0.00013 + index * 0.000016;
        const phase = (index / PLANETS.length) * Math.PI * 2;
        const angle = timestamp * speed + phase + orbitOffset;
        node.style.left = `${width / 2 + Math.cos(angle) * width * rx}px`;
        node.style.top = `${height / 2 + Math.sin(angle) * height * ry}px`;
    });
    orbitFrame = requestAnimationFrame(animatePlanets);
}

function makeAppLink(app) {
    const link = document.createElement("a");
    link.className = "app-link";
    link.href = app.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `Open ${app.name} in a new tab`);
    link.style.setProperty("--app-color", app.color);
    const icon = document.createElement("span");
    icon.className = "app-link-icon";
    icon.textContent = app.mark;
    const name = document.createElement("span");
    name.className = "app-link-name";
    name.textContent = app.name;
    link.append(icon, name);
    return link;
}

function setupAppStack() {
    const linkGrid = $("#app-link-grid");
    APPS.forEach((app) => linkGrid.append(makeAppLink(app)));
    const stage = $("#app-fall-stage");
    const fallLayer = $("#falling-apps");
    APPS.slice(0, 12).forEach((app, index) => {
        const link = makeAppLink(app);
        link.className = "falling-app";
        link.style.background = app.color;
        link.style.zIndex = String(20 - index);
        link.setAttribute("aria-label", `Open ${app.name}`);
        fallLayer.append(link);
        const width = stage.clientWidth || 570;
        const height = stage.clientHeight || 400;
        const column = index % 6;
        const row = Math.floor(index / 6);
        const x = (column - 2.5) * Math.min(58, width * 0.105);
        const landY = height * 0.55 - row * 50;
        const rotation = (index % 2 ? 1 : -1) * (8 + (index % 3) * 4);
        const animation = link.animate(
            [
                { transform: `translate(${x}px, -90px) rotate(${rotation}deg)`, opacity: 0 },
                { transform: `translate(${x}px, ${landY}px) rotate(${rotation}deg)`, opacity: 1, offset: 0.68 },
                { transform: `translate(${x}px, ${landY - 12}px) rotate(${rotation * 0.55}deg)`, opacity: 1, offset: 0.74 },
                { transform: `translate(${x}px, ${landY}px) rotate(${rotation * 0.4}deg)`, opacity: 1 },
            ],
            {
                duration: 6200,
                delay: index * 370,
                iterations: Infinity,
                easing: "cubic-bezier(.36,.07,.19,.97)",
            },
        );
        animation.playbackRate = 0.55;
        fallAnimations.push(animation);
    });
}

let scrollIdleTimer = 0;
let lastScrollY = window.scrollY;
function controlAppFallWithScroll() {
    const nextY = window.scrollY;
    const delta = nextY - lastScrollY;
    lastScrollY = nextY;
    if (!fallAnimations.length || Math.abs(delta) < 1) return;
    const rate = Math.min(3.2, Math.max(1.1, 0.8 + Math.abs(delta) * 0.035));
    fallAnimations.forEach((animation) => {
        animation.playbackRate = delta > 0 ? rate : -rate;
        if (animation.playState === "paused") animation.play();
    });
    window.clearTimeout(scrollIdleTimer);
    scrollIdleTimer = window.setTimeout(() => {
        fallAnimations.forEach((animation) => { animation.playbackRate = 0.55; });
    }, 420);
}

function startAppFallMotion() {
    if (!fallAnimations.length && appFallStage) setupAppStack();
}

function setupWebSearch() {
    const examples = [
        { query: "coffee", title: "A good cup, a quiet corner, a little time.", text: "A few cozy places to start your morning" },
        { query: "animals", title: "Big paws, tiny wings, endless wonder.", text: "Meet some remarkable animal neighbors" },
        { query: "plants", title: "A little green makes a room feel alive.", text: "Easy-growing plants for bright spaces" },
    ];
    let activeExample = 0;
    const input = $("#search-query");
    const result = $("#search-results");
    if (!reducedMotion) {
        window.setInterval(() => {
            if ($("#web-art").hidden || document.activeElement === input) return;
            activeExample = (activeExample + 1) % examples.length;
            input.placeholder = `Try searching for ${examples[activeExample].query}…`;
            result.animate(
                [{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "translateY(0)" }],
                { duration: 420, easing: "ease-out" },
            );
            $(".result-kicker", result).textContent = `A LITTLE SEARCH FOR ${examples[activeExample].query.toUpperCase()}`;
            $("strong", result).textContent = examples[activeExample].title;
            $("span:last-child", result).textContent = examples[activeExample].text;
        }, 2800);
    }
    $("#web-search").addEventListener("submit", (event) => {
        event.preventDefault();
        const query = input.value.trim();
        if (query) window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, "_blank", "noopener,noreferrer");
    });
}

function setupGameLoop() {
    const stage = $("#game-stage");
    const runner = $("#runner");
    const camera = $(".game-camera");
    const habitatLabel = $("#habitat-label");
    const caption = $("#game-caption");
    let animalIndex = 0;
    function runNext() {
        const animal = ANIMALS[animalIndex];
        stage.classList.remove("habitat-grass", "habitat-ice", "habitat-desert", "habitat-water");
        stage.classList.add(animal.className);
        runner.textContent = animal.emoji;
        habitatLabel.textContent = animal.habitat;
        caption.textContent = animal.caption;
        camera.classList.remove("camera-follow");
        runner.style.animation = "none";
        void runner.offsetWidth;
        if (reducedMotion) {
            runner.style.left = "45%";
            return;
        }
        runner.style.left = "";
        runner.style.animation = "";
        runner.addEventListener("animationend", () => {
            camera.classList.add("camera-follow");
            window.setTimeout(() => {
                animalIndex = (animalIndex + 1) % ANIMALS.length;
                runNext();
            }, 620);
        }, { once: true });
    }
    runNext();
}

function setupBubbles() {
    const field = $("#bubble-field");
    const colors = ["#ff9380", "#8dd8cb", "#b8a7ec", "#f2d070", "#8fcf9f", "#e894b7", "#90c7ee"];
    const positions = [
        { left: "2%", top: "4%" }, { left: "15%", top: "7%" },
        { left: "33%", top: "2%" }, { right: "34%", top: "5%" },
        { right: "15%", top: "7%" }, { right: "2%", top: "4%" },
        { left: "2%", top: "21%" }, { left: "8%", top: "36%" },
        { left: "1%", top: "53%" }, { left: "9%", top: "69%" },
        { left: "2%", top: "85%" }, { left: "16%", bottom: "4%" },
        { right: "2%", top: "20%" }, { right: "9%", top: "36%" },
        { right: "1%", top: "53%" }, { right: "9%", top: "69%" },
        { right: "2%", top: "85%" }, { right: "16%", bottom: "4%" },
        { left: "5%", bottom: "17%" }, { left: "21%", bottom: "9%" },
        { left: "38%", bottom: "3%" }, { right: "38%", bottom: "3%" },
        { right: "21%", bottom: "9%" }, { right: "5%", bottom: "17%" },
    ];
    let bubbleNumber = 0;
    let audio = null;

    function popSound() {
        const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextConstructor) return;
        try {
            audio ||= new AudioContextConstructor();
            const play = () => {
                const oscillator = audio.createOscillator();
                const volume = audio.createGain();
                const now = audio.currentTime;
                oscillator.type = "sine";
                oscillator.frequency.setValueAtTime(620, now);
                oscillator.frequency.exponentialRampToValueAtTime(190, now + 0.11);
                volume.gain.setValueAtTime(0.0001, now);
                volume.gain.exponentialRampToValueAtTime(0.075, now + 0.012);
                volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
                oscillator.connect(volume);
                volume.connect(audio.destination);
                oscillator.start(now);
                oscillator.stop(now + 0.15);
            };
            if (audio.state === "suspended") audio.resume().then(play).catch((error) => console.warn("Bubble sound could not start:", error));
            else play();
        } catch (error) {
            console.warn("Bubble sound could not start:", error);
        }
    }

    function addBubble(anchorIndex) {
        const index = bubbleNumber++;
        const bubble = document.createElement("button");
        bubble.className = "bubble";
        bubble.type = "button";
        bubble.setAttribute("aria-label", `Pop the ${["coral", "aqua", "lilac", "butter", "mint", "rose", "sky"][index % 7]} bubble`);
        bubble.style.setProperty("--bubble-color", colors[index % colors.length]);
        bubble.style.setProperty("--size", `${18 + ((index * 19) % 46)}px`);
        bubble.style.setProperty("--duration", `${4 + (index % 6) * 1.1}s`);
        bubble.style.setProperty("--delay", `${-(index % 7)}s`);
        Object.assign(bubble.style, positions[anchorIndex]);
        bubble.addEventListener("click", () => {
            bubble.disabled = true;
            popSound();
            bubble.animate(
                [
                    { transform: "scale(1)", opacity: 0.5 },
                    { transform: "scale(1.42)", opacity: 0 },
                ],
                { duration: 180, easing: "ease-in" },
            ).finished.then(() => {
                bubble.remove();
                window.setTimeout(() => addBubble(anchorIndex), 420);
            });
        });
        field.append(bubble);
    }

    positions.forEach((_, index) => addBubble(index));
}

function setupBinaryRain() {
    const field = $("#binary-rain");
    const count = Math.min(46, Math.max(14, Math.floor(window.innerWidth / 28)));
    for (let index = 0; index < count; index += 1) {
        const stream = document.createElement("span");
        const digits = Array.from(
            { length: 11 + Math.floor(Math.random() * 15) },
            () => (Math.random() < 0.5 ? "0" : "1"),
        ).join("\n");
        stream.className = "binary-stream";
        stream.textContent = digits;
        stream.style.left = `${((index + 0.5) / count) * 100}%`;
        stream.style.setProperty("--fall-duration", `${11 + Math.random() * 12}s`);
        stream.style.setProperty("--fall-delay", `${-Math.random() * 20}s`);
        stream.style.setProperty("--stream-opacity", `${0.12 + Math.random() * 0.2}`);
        field.append(stream);
    }
}

function setupThemeColor() {
    const darkMode = window.matchMedia("(prefers-color-scheme: dark)");
    const themeColor = $('meta[name="theme-color"]');
    const updateColor = () => {
        themeColor?.setAttribute("content", darkMode.matches ? "#17191c" : "#f5f6f7");
    };
    updateColor();
    if (darkMode.addEventListener) darkMode.addEventListener("change", updateColor);
    else darkMode.addListener(updateColor);
}

function setupRevealObserver() {
    if (!("IntersectionObserver" in window) || reducedMotion) return;
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-in-view");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.14 },
    );
    $$(".section-heading, .category-card, .detail-copy, .project-section-heading").forEach((element, index) => {
        element.classList.add("reveal-on-scroll");
        element.style.transitionDelay = `${Math.min(index % 3, 2) * 80}ms`;
        observer.observe(element);
    });
}

function moveCatchGameCatcher(clientX) {
    if (!catchGameActive) return;
    const bounds = catchGameArena.getBoundingClientRect();
    const halfWidth = gameCatcher.offsetWidth / 2;
    catchGameX = Math.max(
        halfWidth,
        Math.min(bounds.width - halfWidth, clientX - bounds.left),
    );
    gameCatcher.style.left = `${catchGameX}px`;
}

function getCatchGamePostMilestoneScore() {
    return Math.max(0, catchGamePeakScore - 2000);
}

function spawnCatchGameItem() {
    const postMilestoneScore = getCatchGamePostMilestoneScore();
    const bombChance = catchGamePeakScore > 2000
        ? Math.min(0.45, 0.20 + postMilestoneScore * 0.00005)
        : 0.14;
    const isBomb = Math.random() < bombChance;
    const token = isBomb
        ? { name: "Bomb", image: "./image/bom.png" }
        : CODING_ICONS[Math.floor(Math.random() * CODING_ICONS.length)];
    const element = document.createElement("span");
    element.className = `catch-game-token${isBomb ? " is-bomb" : ""}`;
    element.setAttribute(
        "aria-label",
        isBomb ? "Bomb, minus 500 points" : `${token.name}, plus 100 points`,
    );
    const image = document.createElement("img");
    image.src = token.image;
    image.alt = "";
    element.append(image);
    if (isBomb) {
        const minus = document.createElement("span");
        minus.className = "catch-game-bomb-mark";
        minus.textContent = "−";
        element.append(minus);
    }
    catchGameItemsLayer.append(element);
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const x = Math.random() * Math.max(0, catchGameArena.clientWidth - width);
    element.style.left = `${x}px`;
    element.style.top = `${-height}px`;
    catchGameItems.push({
        element,
        x,
        y: -height,
        width,
        height,
        speed:
            145 +
            Math.random() * 75 +
            Math.min(catchGamePeakScore, 1400) / 40 +
            Math.min(postMilestoneScore * 0.045, 180),
        isBomb,
    });
}

function updateCatchGameScore(isBomb) {
    if (isBomb) {
        catchGameScoreValue = Math.max(0, catchGameScoreValue - 500);
        catchGameStatus.textContent = "Bomb! You lost 500 points. Your score can't go below 0.";
    } else {
        catchGameScoreValue += 100;
        catchGameStatus.textContent = "Nice catch! +100 points.";
    }
    catchGamePeakScore = Math.max(catchGamePeakScore, catchGameScoreValue);
    catchGameScoreLabel.textContent = String(catchGameScoreValue);
    const scoreInNightCycle = (catchGameScoreValue - 2000) % 3000;
    const isNightRound =
        catchGameScoreValue >= 2000 && scoreInNightCycle < 1000;
    const wasNightRound = catchGameArena.classList.contains("is-dark-round");
    catchGameArena.classList.toggle("is-dark-round", isNightRound);
    if (isNightRound && !wasNightRound) {
        catchGameStatus.textContent = "Night round! Keep catching until daylight.";
    } else if (!isNightRound && wasNightRound) {
        catchGameStatus.textContent = "Daylight! Keep catching the code.";
    }
}

function runCatchGameFrame(timestamp) {
    if (!catchGameActive) return;
    const delta = Math.min((timestamp - catchGameLastFrame) / 1000, 0.05);
    catchGameLastFrame = timestamp;
    catchGameSpawnElapsed += delta * 1000;
    if (catchGameSpawnElapsed >= catchGameSpawnDelay) {
        spawnCatchGameItem();
        catchGameSpawnElapsed -= catchGameSpawnDelay;
        const spawnSpeedup = Math.min(
            getCatchGamePostMilestoneScore() / 20,
            350,
        );
        catchGameSpawnDelay = Math.max(
            350,
            700 + Math.random() * 400 - spawnSpeedup,
        );
    }

    const catcherWidth = gameCatcher.offsetWidth;
    const catcherHeight = gameCatcher.offsetHeight;
    const catcherLeft = catchGameX - catcherWidth / 2;
    const catcherTop = catchGameArena.clientHeight - catcherHeight - 8;
    const remainingItems = [];
    catchGameItems.forEach((item) => {
        item.y += item.speed * delta;
        item.element.style.top = `${item.y}px`;
        const caught =
            item.y + item.height >= catcherTop &&
            item.y <= catcherTop + catcherHeight &&
            item.x < catcherLeft + catcherWidth &&
            item.x + item.width > catcherLeft;
        if (caught) {
            item.element.remove();
            updateCatchGameScore(item.isBomb);
        } else if (item.y > catchGameArena.clientHeight) {
            item.element.remove();
        } else {
            remainingItems.push(item);
        }
    });
    catchGameItems = remainingItems;
    catchGameFrame = window.requestAnimationFrame(runCatchGameFrame);
}

function startCatchGame() {
    if (catchGameDialog.open) return;
    catchGameActive = false;
    window.cancelAnimationFrame(catchGameFrame);
    window.clearTimeout(catchGameStartTimer);
    catchGameItems.forEach((item) => item.element.remove());
    catchGameItems = [];
    catchGameScoreValue = 0;
    catchGamePeakScore = 0;
    catchGameSpawnElapsed = 0;
    catchGameSpawnDelay = 800;
    catchGameLastFrame = 0;
    catchGameScoreLabel.textContent = "0";
    catchGameStatus.textContent =
        "Catch HTML, CSS, Java, JavaScript, Python, and Godot. Night rounds run from 2,000–3,000 and 5,000–6,000 points, then repeat every 3,000 points. After 2,000 points, bombs become more common and falling objects speed up.";
    catchGameArena.classList.remove("is-running", "is-dark-round");
    catchGameArena.style.setProperty(
        "--catcher-drop-duration",
        reducedMotion ? "0ms" : "650ms",
    );
    catchGameDialog.showModal();
    catchGameX = catchGameArena.clientWidth / 2;
    gameCatcher.style.left = `${catchGameX}px`;
    catchGameArena.focus();
    window.requestAnimationFrame(() => {
        if (!catchGameDialog.open) return;
        catchGameArena.classList.add("is-running");
        catchGameStartTimer = window.setTimeout(() => {
            if (!catchGameDialog.open) return;
            catchGameActive = true;
            catchGameLastFrame = performance.now();
            catchGameFrame = window.requestAnimationFrame(runCatchGameFrame);
        }, reducedMotion ? 0 : 680);
    });
}

function stopCatchGame() {
    catchGameActive = false;
    window.cancelAnimationFrame(catchGameFrame);
    window.clearTimeout(catchGameStartTimer);
    catchGameItems.forEach((item) => item.element.remove());
    catchGameItems = [];
    catchGameArena.classList.remove("is-running", "is-dark-round");
}

function setupEvents() {
    $("#open-auth").addEventListener("click", openAuthDialog);
    $("#open-signup").addEventListener("click", openSignupDialog);
    $("#google-signin").addEventListener("click", handleGoogleSignIn);
    $("#link-google").addEventListener("click", handleLinkExisting);
    $("#signout-button").addEventListener("click", async () => {
        try {
            await signOut(getServices().auth);
        } catch (error) {
            console.error("Could not sign out:", error);
            showToast(`Could not sign out: ${friendlyAuthError(error)}`);
        }
    });
    $$("[data-close-dialog]").forEach((button) => {
        button.addEventListener("click", () => closeDialog(button.closest("dialog")));
    });
    [authDialog, projectDialog, catchGameDialog].forEach((dialog) => {
        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) closeDialog(dialog);
        });
        dialog.addEventListener("cancel", (event) => {
            event.preventDefault();
            closeDialog(dialog);
        });
    });
    catchGameDialog.addEventListener("close", stopCatchGame);
    $("#start-catch-game").addEventListener("click", startCatchGame);
    catchGameArena.addEventListener("pointerdown", (event) => {
        if (!catchGameActive) return;
        catchGameArena.setPointerCapture(event.pointerId);
        moveCatchGameCatcher(event.clientX);
    });
    catchGameArena.addEventListener("pointermove", (event) => {
        moveCatchGameCatcher(event.clientX);
    });
    catchGameArena.addEventListener("keydown", (event) => {
        if (!catchGameActive) return;
        const key = event.key.toLowerCase();
        if (key !== "arrowleft" && key !== "arrowright" && key !== "a" && key !== "d") return;
        event.preventDefault();
        const direction = key === "arrowleft" || key === "a" ? -1 : 1;
        const bounds = catchGameArena.getBoundingClientRect();
        const halfWidth = gameCatcher.offsetWidth / 2;
        catchGameX = Math.max(
            halfWidth,
            Math.min(bounds.width - halfWidth, catchGameX + direction * 34),
        );
        gameCatcher.style.left = `${catchGameX}px`;
    });
    $$(".category-card").forEach((card) => {
        card.addEventListener("click", () => openCategory(card.dataset.category));
    });
    $("#back-to-worlds").addEventListener("click", () => showPlaygrounds());
    $$('a.brand[href="#playgrounds"]').forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            goHome();
        });
    });
    $("#add-project").addEventListener("click", () => openProjectDialog());
    $("#empty-add-project").addEventListener("click", () => openProjectDialog());
    $("#project-form").addEventListener("submit", saveProject);
    $("#upload-image").addEventListener("click", () => imageFileInput.click());
    imageFileInput.addEventListener("change", handleImageUpload);
    $("#project-image").addEventListener("input", () => {
        uploadedImage = "";
        updateImagePreview();
        $("#image-status").textContent = $("#project-image").value.trim()
            ? safeImageUrl($("#project-image").value.trim())
                ? "Using the image URL above."
                : "Enter a valid image URL or relative image path."
            : "Or choose a picture from your device.";
    });
    $("#clear-image").addEventListener("click", () => {
        uploadedImage = "";
        $("#project-image").value = "";
        imageFileInput.value = "";
        $("#image-status").textContent = "No image selected. The project icon will be used.";
        updateImagePreview();
    });
    $$("[data-scroll-top]").forEach((button) => {
        button.addEventListener("click", () => goHome());
    });
    window.addEventListener("popstate", () => {
        const category = window.location.hash.slice(1);
        if (CATEGORIES[category]) openCategory(category, false);
        else showPlaygrounds(false);
    });
}

setupThemeColor();
setupEvents();
initializeFirebase();
