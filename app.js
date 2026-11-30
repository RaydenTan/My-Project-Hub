import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
    getAuth,
    getRedirectResult,
    GoogleAuthProvider,
    linkWithRedirect,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signInWithRedirect,
    signOut,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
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
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyAHAOE0vZdmReO2RBKTctXDYtI1xG-RO6M",
    authDomain: "my-project-hub-d6571.firebaseapp.com",
    projectId: "my-project-hub-d6571",
    storageBucket: "my-project-hub-d6571.firebasestorage.app",
    messagingSenderId: "94075525139",
    appId: "1:94075525139:web:f762c2b2577629f6cdc7e6",
};
const ADMIN_EMAIL = "testing856856@gmail.com";
const ADMIN_USERNAME = "rayden";
const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,20}$/;
const STARTER_PROJECT = {
    name: "Math Solver++",
    description:
        "A versatile math toolkit for arithmetic, algebra, geometry, statistics, and graphing, with a handy unit converter.",
    link: "https://math-solver-e6ns.onrender.com/",
    image: "image.png",
    icon: "➗",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const projectsCollection = collection(db, "projects");

const authGate = document.querySelector("#auth-gate");
const gateStatus = document.querySelector("#gate-status");
const hubShell = document.querySelector("#hub-shell");
const projectGrid = document.querySelector("#project-grid");
const projectCount = document.querySelector("#project-count");
const projectDialog = document.querySelector("#project-dialog");
const projectForm = document.querySelector("#project-form");
const projectError = document.querySelector("#form-error");
const projectImageInput = document.querySelector("#project-image");
const projectImageFile = document.querySelector("#project-image-file");
const imagePreview = document.querySelector("#image-preview");
const imagePreviewImage = document.querySelector("#image-preview-img");
const imageUploadStatus = document.querySelector("#image-upload-status");
const clearImageButton = document.querySelector("#clear-image-button");
const authDialog = document.querySelector("#auth-dialog");
const authError = document.querySelector("#auth-error");
const googleSigninButton = document.querySelector("#google-signin-button");
const linkGoogleButton = document.querySelector("#link-google-button");
const linkEmailInput = document.querySelector("#link-email");
const linkPasswordInput = document.querySelector("#link-password");
const linkStatus = document.querySelector("#link-status");
const connectionMessage = document.querySelector("#connection-message");
const toast = document.querySelector("#toast");
const manageButton = document.querySelector("#manage-button");
const accountButton = document.querySelector("#account-button");
const signoutButton = document.querySelector("#signout-button");
let editingId = null;
let currentUser = null;
let currentProjects = [];
let unsubscribeProjects = null;
let selectedImageData = "";
let toastTimer;
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

function isAdmin(user) {
    return Boolean(
        user &&
        user.email &&
        user.email.toLowerCase() === ADMIN_EMAIL &&
        user.emailVerified &&
        user.providerData?.some(
            (provider) => provider.providerId === "google.com",
        ),
    );
}

function safeHttpUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:"
            ? url.href
            : null;
    } catch {
        return null;
    }
}

function safeImageUrl(value) {
    if (!value) return null;
    if (
        /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(value) &&
        value.length <= 500000
    ) {
        return value;
    }
    try {
        const url = new URL(value, window.location.href);
        return url.protocol === "https:" || url.protocol === "http:"
            ? url.href
            : null;
    } catch {
        return null;
    }
}

function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener("load", () => resolve(String(reader.result)));
        reader.addEventListener("error", () =>
            reject(
                reader.error ||
                    new Error("Could not read the compressed image."),
            ),
        );
        reader.readAsDataURL(blob);
    });
}

async function compressImage(file) {
    if (!file.type.startsWith("image/"))
        throw new Error("Choose an image file.");
    if (file.size > 8 * 1024 * 1024)
        throw new Error("Choose an image smaller than 8 MB.");

    const bitmap = await createImageBitmap(file);
    try {
        for (const maxEdge of [512, 384, 256]) {
            const scale = Math.min(
                1,
                maxEdge / Math.max(bitmap.width, bitmap.height),
            );
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            const context = canvas.getContext("2d");
            if (!context)
                throw new Error(
                    "Image processing is unavailable in this browser.",
                );
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

            const blob = await new Promise((resolve) =>
                canvas.toBlob(resolve, "image/webp", 0.8),
            );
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
    throw new Error(
        "This image is still too large after compression. Try a simpler or smaller image.",
    );
}

function showImagePreview(source, status) {
    if (source) {
        imagePreviewImage.src = source;
        imagePreview.hidden = false;
        clearImageButton.hidden = false;
    } else {
        imagePreviewImage.removeAttribute("src");
        imagePreview.hidden = true;
        clearImageButton.hidden = true;
    }
    imageUploadStatus.textContent = status;
}

function resetImagePicker(project) {
    projectImageFile.value = "";
    selectedImageData =
        project && project.image && project.image.startsWith("data:image/")
            ? project.image
            : "";
    projectImageInput.value = selectedImageData
        ? ""
        : project
          ? project.image || ""
          : "";
    const imageSource =
        selectedImageData || safeImageUrl(projectImageInput.value);
    showImagePreview(
        imageSource,
        imageSource
            ? "Current project image. Upload another image or clear it."
            : "Or choose a picture from your device.",
    );
}

function makeProjectIcon(value) {
    const icon = document.createElement("span");
    icon.className = "project-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = value || "✦";
    return icon;
}

function renderProjects(projects) {
    projectCount.textContent = `${projects.length} ${projects.length === 1 ? "project" : "projects"}`;
    projectGrid.replaceChildren();

    if (projects.length === 0) {
        const emptyState = document.createElement("div");
        emptyState.className = "empty-state";
        emptyState.innerHTML =
            '<span class="empty-icon" aria-hidden="true">✦</span><h3>Your next big thing goes here.</h3><p>Projects you add will appear here for everyone to see.</p>';
        projectGrid.append(emptyState);
        return;
    }

    projects.forEach((project, index) => {
        const card = document.createElement("article");
        card.className = "project-card";

        const link = document.createElement("a");
        link.className = "project-card-link";
        link.href = safeHttpUrl(project.link) || "#";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.setAttribute("aria-label", `Open ${project.name} in a new tab`);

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
            image.addEventListener(
                "error",
                () => image.replaceWith(makeProjectIcon(project.icon)),
                { once: true },
            );
            visual.append(image);
        } else {
            visual.append(makeProjectIcon(project.icon));
        }

        const arrow = document.createElement("span");
        arrow.className = "project-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "↗";
        visual.append(arrow);

        const content = document.createElement("div");
        content.className = "project-content";
        const title = document.createElement("h3");
        title.textContent = project.name;
        const description = document.createElement("p");
        description.textContent = project.description;
        content.append(title, description);
        link.append(visual, content);
        card.append(link);

        if (isAdmin(currentUser)) {
            const actions = document.createElement("div");
            actions.className = "card-actions";
            const editButton = document.createElement("button");
            editButton.className = "card-action";
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () =>
                openProjectDialog(project),
            );
            const deleteButton = document.createElement("button");
            deleteButton.className = "card-action";
            deleteButton.type = "button";
            deleteButton.textContent = "Remove";
            deleteButton.addEventListener("click", () =>
                removeProject(project.id),
            );
            actions.append(editButton, deleteButton);
            card.append(actions);
        }
        projectGrid.append(card);
    });
}

function showGate(message) {
    authGate.hidden = false;
    hubShell.hidden = true;
    gateStatus.textContent = message;
}

function showHub(user) {
    currentUser = user;
    authGate.hidden = true;
    hubShell.hidden = false;
    if (isAdmin(user)) {
        manageButton.hidden = false;
        manageButton.textContent = "Add project";
        accountButton.hidden = true;
        signoutButton.hidden = false;
    } else {
        manageButton.hidden = true;
        accountButton.hidden = false;
        accountButton.textContent = `${user.displayName || user.email} · view only`;
        signoutButton.hidden = false;
    }
    renderProjects(currentProjects);
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(
        () => toast.classList.remove("visible"),
        3600,
    );
}

function showFirebaseError(error, context) {
    console.error(`${context}:`, error);
    const message =
        error && error.message
            ? error.message
            : "An unexpected Firebase error occurred.";
    showToast(`${context}: ${message}`);
}

function friendlyAuthError(error) {
    const messages = {
        "auth/account-exists-with-different-credential":
            "This Gmail already has an older email/password account. Use the ‘Link an existing account’ section first.",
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
        "auth/too-many-requests":
            "Too many attempts. Please wait a while and try again.",
        "auth/network-request-failed":
            "Network error. Check your connection and try again.",
        "auth/user-disabled": "This account has been disabled.",
        "auth/provider-already-linked":
            "This account is already linked to Google. Use Continue with Google.",
        "permission-denied":
            "Firestore denied access. Publish the updated Firestore rules, then try again.",
    };
    return (
        messages[error.code] ||
        error.message ||
        "Authentication failed. Please try again."
    );
}

function startProjectListener() {
    if (unsubscribeProjects) unsubscribeProjects();
    projectGrid.innerHTML =
        '<div class="empty-state"><span class="empty-icon" aria-hidden="true">…</span><h3>Loading projects</h3><p>Connecting to the shared collection.</p></div>';
    connectionMessage.textContent = "Loading projects for your account…";

    unsubscribeProjects = onSnapshot(
        query(projectsCollection, orderBy("createdAt", "desc")),
        (snapshot) => {
            currentProjects = snapshot.docs.map((projectDocument) => ({
                id: projectDocument.id,
                ...projectDocument.data(),
            }));
            renderProjects(currentProjects);
            connectionMessage.textContent =
                "You are signed in. Only the admin account can manage projects.";
            connectionMessage.classList.remove("connection-error");
        },
        (error) => {
            console.error("Could not load projects from Firestore:", error);
            connectionMessage.textContent =
                "Could not load the project collection. Check the latest Firestore rules and your network connection.";
            connectionMessage.classList.add("connection-error");
            projectGrid.innerHTML =
                '<div class="empty-state"><span class="empty-icon" aria-hidden="true">!</span><h3>Projects unavailable</h3><p>Check that you are signed in and the Firestore rules are published.</p></div>';
        },
    );
}

function stopProjectListener() {
    if (unsubscribeProjects) {
        unsubscribeProjects();
        unsubscribeProjects = null;
    }
    currentProjects = [];
}

function openProjectDialog(project) {
    if (!isAdmin(currentUser)) {
        showToast(`Admin access is limited to ${ADMIN_EMAIL}.`);
        return;
    }
    editingId = project ? project.id : null;
    projectForm.reset();
    projectForm.elements.icon.value = project ? project.icon : "✦";
    projectForm.elements.name.value = project ? project.name : "";
    projectForm.elements.description.value = project ? project.description : "";
    projectForm.elements.link.value = project ? project.link : "";
    resetImagePicker(project);
    document.querySelector("#dialog-title").innerHTML =
        `${project ? "Edit" : "Add"} a project<span class="heading-period">.</span>`;
    document.querySelector("#submit-label").textContent = project
        ? "Save changes"
        : "Add project";
    projectError.textContent = "";
    projectDialog.showModal();
    projectForm.elements.name.focus();
}

function closeProjectDialog() {
    projectDialog.close();
    editingId = null;
}

function openAuthDialog() {
    authError.textContent = "";
    linkStatus.textContent = "";
    linkEmailInput.value = "";
    linkPasswordInput.value = "";
    authDialog.showModal();
}

function closeAuthDialog() {
    authDialog.close();
    authError.textContent = "";
}

function setButtonLoading(button, loading, loadingText, normalText) {
    button.disabled = loading;
    button.classList.toggle("is-loading", loading);
    button.querySelector(".button-label").textContent = loading
        ? loadingText
        : normalText;
}

async function continueWithGoogle() {
    authError.textContent = "";
    setButtonLoading(
        googleSigninButton,
        true,
        "Opening Google…",
        "Continue with Google",
    );
    try {
        await signInWithRedirect(auth, googleProvider);
    } catch (error) {
        console.error("Google sign-in failed:", error);
        authError.textContent = friendlyAuthError(error);
        setButtonLoading(
            googleSigninButton,
            false,
            "Opening Google…",
            "Continue with Google",
        );
    }
}

async function linkExistingAccountToGoogle() {
    authError.textContent = "";
    linkStatus.textContent = "";
    const email = linkEmailInput.value.trim().toLowerCase();
    const password = linkPasswordInput.value;
    if (!email.endsWith("@gmail.com")) {
        linkStatus.textContent =
            "Use the Gmail address already attached to your old Project Hub account.";
        return;
    }
    if (!password) {
        linkStatus.textContent =
            "Enter the password for your existing account.";
        return;
    }

    setButtonLoading(
        linkGoogleButton,
        true,
        "Connecting…",
        "Link Google to existing account",
    );
    try {
        const credential = await signInWithEmailAndPassword(
            auth,
            email,
            password,
        );
        if (credential.user.email?.toLowerCase() !== email) {
            throw new Error(
                "The signed-in account does not match the Gmail address entered.",
            );
        }
        const alreadyLinked = credential.user.providerData.some(
            (provider) => provider.providerId === "google.com",
        );
        if (alreadyLinked) {
            linkStatus.textContent =
                "Google is already linked. Use Continue with Google instead.";
            setButtonLoading(
                linkGoogleButton,
                false,
                "Connecting…",
                "Link Google to existing account",
            );
            await signOut(auth);
            return;
        }
        await linkWithRedirect(credential.user, googleProvider);
    } catch (error) {
        console.error("Could not link existing account:", error);
        linkStatus.textContent = friendlyAuthError(error);
        setButtonLoading(
            linkGoogleButton,
            false,
            "Connecting…",
            "Link Google to existing account",
        );
    }
}

async function seedStarterProject() {
    const markerRef = doc(db, "siteMeta", "starter-project");
    const projectRef = doc(db, "projects", "math-solver-plus");
    await runTransaction(db, async (transaction) => {
        const [marker, existingProject] = await Promise.all([
            transaction.get(markerRef),
            transaction.get(projectRef),
        ]);
        if (marker.exists()) return;
        if (!existingProject.exists()) {
            transaction.set(projectRef, {
                ...STARTER_PROJECT,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
        }
        transaction.set(markerRef, { initializedAt: serverTimestamp() });
    });
}

manageButton.addEventListener("click", () => {
    if (isAdmin(currentUser)) openProjectDialog(null);
    else openAuthDialog(false);
});
document
    .querySelector("#gate-signin")
    .addEventListener("click", openAuthDialog);
googleSigninButton.addEventListener("click", continueWithGoogle);
linkGoogleButton.addEventListener("click", linkExistingAccountToGoogle);

signoutButton.addEventListener("click", async () => {
    try {
        await signOut(auth);
    } catch (error) {
        showFirebaseError(error, "Could not sign out");
    }
});
accountButton.addEventListener("click", () => {
    showToast(
        `Signed in as ${currentUser.displayName || currentUser.email}. Admin access is limited to ${ADMIN_EMAIL}.`,
    );
});

document
    .querySelector("#close-dialog")
    .addEventListener("click", closeProjectDialog);
document
    .querySelector("#cancel-dialog")
    .addEventListener("click", closeProjectDialog);
projectDialog.addEventListener("click", (event) => {
    if (event.target === projectDialog) closeProjectDialog();
});
document
    .querySelector("#choose-image-button")
    .addEventListener("click", () => projectImageFile.click());
projectImageFile.addEventListener("change", async () => {
    const file = projectImageFile.files && projectImageFile.files[0];
    if (!file) return;

    projectError.textContent = "";
    imageUploadStatus.textContent = "Optimizing image…";
    try {
        const result = await compressImage(file);
        selectedImageData = result.data;
        projectImageInput.value = "";
        showImagePreview(
            selectedImageData,
            `${file.name} · optimized to ${result.width} × ${result.height}px`,
        );
    } catch (error) {
        selectedImageData = "";
        projectImageFile.value = "";
        showImagePreview("", "Choose a JPG, PNG, GIF, or WebP image.");
        projectError.textContent =
            error.message || "Could not process this image.";
    }
});
projectImageInput.addEventListener("input", () => {
    selectedImageData = "";
    projectImageFile.value = "";
    const value = projectImageInput.value.trim();
    if (!value) {
        showImagePreview("", "Or choose a picture from your device.");
        return;
    }
    const source = safeImageUrl(value);
    showImagePreview(
        source,
        source
            ? "Using the image URL above."
            : "Enter a valid image URL or relative image path.",
    );
});
clearImageButton.addEventListener("click", () => {
    selectedImageData = "";
    projectImageInput.value = "";
    projectImageFile.value = "";
    showImagePreview("", "No image selected. The project icon will be used.");
});
imagePreviewImage.addEventListener("error", () => {
    imagePreview.hidden = true;
    imageUploadStatus.textContent =
        "Could not preview this image. Check the URL or choose another image.";
});
projectForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!isAdmin(currentUser)) {
        projectError.textContent = `Sign in with the verified ${ADMIN_EMAIL} account before saving.`;
        return;
    }
    const data = new FormData(projectForm);
    const name = String(data.get("name") || "").trim();
    const description = String(data.get("description") || "").trim();
    const link = safeHttpUrl(String(data.get("link") || "").trim());
    const imageInput = String(data.get("image") || "").trim();
    const imageUrl = imageInput ? safeImageUrl(imageInput) : "";
    const image = selectedImageData || imageUrl || "";

    if (!name || !description) {
        projectError.textContent =
            "Please enter a project name and description.";
        return;
    }
    if (!link) {
        projectError.textContent =
            "Enter a valid project URL beginning with http:// or https://.";
        return;
    }
    if (imageInput && !imageUrl) {
        projectError.textContent =
            "Enter a valid image URL or a relative image path such as image.png.";
        return;
    }
    if (image.length > 500000) {
        projectError.textContent =
            "This image is too large to save. Choose a smaller image.";
        return;
    }

    const project = {
        name,
        description,
        link,
        image: imageInput,
        icon: String(data.get("icon") || "").trim() || "✦",
        updatedAt: serverTimestamp(),
    };
    try {
        if (editingId) {
            await updateDoc(doc(db, "projects", editingId), project);
            showToast("Project updated.");
        } else {
            await addDoc(projectsCollection, {
                ...project,
                createdAt: serverTimestamp(),
            });
            showToast("Project added.");
        }
        closeProjectDialog();
    } catch (error) {
        projectError.textContent =
            error.code === "permission-denied"
                ? "Firebase denied this change. Check that the admin email is verified and the latest Firestore rules are published."
                : error.message || "Could not save this project.";
        console.error("Could not save project:", error);
    }
});

async function removeProject(id) {
    const project = currentProjects.find((item) => item.id === id);
    if (
        !isAdmin(currentUser) ||
        !project ||
        !window.confirm(`Remove "${project.name}" from your projects?`)
    )
        return;
    try {
        await deleteDoc(doc(db, "projects", id));
        showToast("Project removed.");
    } catch (error) {
        showFirebaseError(error, "Could not remove project");
    }
}

document
    .querySelector("#close-auth")
    .addEventListener("click", closeAuthDialog);
authDialog.addEventListener("click", (event) => {
    if (event.target === authDialog) closeAuthDialog();
});

document.querySelector("#year").textContent = new Date().getFullYear();

getRedirectResult(auth)
    .then(async (result) => {
        if (result?.operationType === "link") {
            // Linking keeps the original password sign-in session active. Sign out so
            // the next session is a fresh Google sign-in, which the Firestore rules require.
            await signOut(auth);
            showGate(
                "Google is linked. Now choose Continue with Google to sign in.",
            );
            showToast(
                "Google account linked successfully. Sign in with Google now.",
            );
            return;
        }
        if (result?.user) {
            showToast("Google sign-in successful.");
        }
    })
    .catch((error) => {
        console.error("Google redirect sign-in failed:", error);
        showGate(friendlyAuthError(error));
    });

onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    stopProjectListener();

    if (!user) {
        showGate("Continue with Google to view the project collection.");
        return;
    }

    const email = String(user.email || "").toLowerCase();
    if (!email.endsWith("@gmail.com")) {
        await signOut(auth);
        showGate("Please use a personal Gmail account ending in @gmail.com.");
        return;
    }

    const hasGoogleProvider = user.providerData.some(
        (provider) => provider.providerId === "google.com",
    );
    if (!hasGoogleProvider) {
        showGate(
            "This is an older email/password account. Open sign in and use ‘Link an existing account’ to connect Google.",
        );
        return;
    }

    if (!user.emailVerified) {
        await signOut(auth);
        showGate(
            "Google could not confirm this email address. Try another Gmail account.",
        );
        return;
    }

    if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
    showHub(user);

    if (isAdmin(user)) {
        try {
            await seedStarterProject();
        } catch (error) {
            console.error("Could not initialize the starter project:", error);
            showToast(
                "Could not initialize Math Solver++. Check that the latest Firestore rules are published.",
            );
        }
    }
    if (auth.currentUser && auth.currentUser.uid === user.uid)
        startProjectListener();
});
