import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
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
  description: "A versatile math toolkit for arithmetic, algebra, geometry, statistics, and graphing, with a handy unit converter.",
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
const authForm = document.querySelector("#auth-form");
const authError = document.querySelector("#auth-error");
const authUsername = document.querySelector("#auth-username");
const usernameField = document.querySelector("#username-field");
const connectionMessage = document.querySelector("#connection-message");
const toast = document.querySelector("#toast");
const manageButton = document.querySelector("#manage-button");
const accountButton = document.querySelector("#account-button");
const signoutButton = document.querySelector("#signout-button");
let editingId = null;
let signingUp = false;
let currentUser = null;
let currentProjects = [];
let unsubscribeProjects = null;
let selectedImageData = "";
let toastTimer;
const usernameReservations = new Map();

function isAdmin(user) {
  return Boolean(
    user &&
    user.email &&
    user.email.toLowerCase() === ADMIN_EMAIL &&
    user.emailVerified
  );
}

function usernameError(code, message) {
  return Object.assign(new Error(message), { code });
}

async function reserveUsername(user, enteredUsername) {
  const displayName = String(enteredUsername || "").trim();
  if (!USERNAME_PATTERN.test(displayName)) {
    throw usernameError("username/invalid", "Use a username with 3–20 letters, numbers, dots, underscores, or hyphens.");
  }

  const username = displayName.toLowerCase();
  if (username === ADMIN_USERNAME && user.email.toLowerCase() !== ADMIN_EMAIL) {
    throw usernameError("username/taken", "That username is reserved for the site admin.");
  }
  const usernameRef = doc(db, "usernames", username);
  await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(usernameRef);
    if (existing.exists()) {
      if (existing.data().uid !== user.uid) {
        throw usernameError("username/taken", "That username is already taken. Try another one.");
      }
      return;
    }

    transaction.set(usernameRef, {
      uid: user.uid,
      username,
      displayName,
      createdAt: serverTimestamp(),
    });
  });
}

function ensureUsernameReserved(user) {
  const existingTask = usernameReservations.get(user.uid);
  if (existingTask) return existingTask;

  const task = reserveUsername(user, user.displayName).finally(() => {
    usernameReservations.delete(user.uid);
  });
  usernameReservations.set(user.uid, task);
  return task;
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function safeImageUrl(value) {
  if (!value) return null;
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(value) && value.length <= 500000) {
    return value;
  }
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.addEventListener("error", () => reject(reader.error || new Error("Could not read the compressed image.")));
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
  selectedImageData = project && project.image && project.image.startsWith("data:image/")
    ? project.image
    : "";
  projectImageInput.value = selectedImageData ? "" : project ? project.image || "" : "";
  const imageSource = selectedImageData || safeImageUrl(projectImageInput.value);
  showImagePreview(
    imageSource,
    imageSource ? "Current project image. Upload another image or clear it." : "Or choose a picture from your device."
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
    emptyState.innerHTML = '<span class="empty-icon" aria-hidden="true">✦</span><h3>Your next big thing goes here.</h3><p>Projects you add will appear here for everyone to see.</p>';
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
      image.addEventListener("error", () => image.replaceWith(makeProjectIcon(project.icon)), { once: true });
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
      editButton.addEventListener("click", () => openProjectDialog(project));
      const deleteButton = document.createElement("button");
      deleteButton.className = "card-action";
      deleteButton.type = "button";
      deleteButton.textContent = "Remove";
      deleteButton.addEventListener("click", () => removeProject(project.id));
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
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3600);
}

function showFirebaseError(error, context) {
  console.error(`${context}:`, error);
  const message = error && error.message ? error.message : "An unexpected Firebase error occurred.";
  showToast(`${context}: ${message}`);
}

function friendlyAuthError(error) {
  const messages = {
    "auth/configuration-not-found": "Firebase Authentication is not set up for this project yet. Enable Email/Password sign-in in Firebase Console.",
    "auth/email-already-in-use": "That email already has an account. Sign in instead.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/operation-not-allowed": "Email/password sign-in is disabled in Firebase Console.",
    "auth/weak-password": "Choose a password with at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Please wait a while and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/user-disabled": "This account has been disabled.",
    "username/taken": "That username is already taken. Try another one.",
    "username/invalid": "Use a username with 3–20 letters, numbers, dots, underscores, or hyphens.",
    "username/missing": "This account has no saved username. Create an account with a username to continue.",
    "permission-denied": "Firestore denied access. Publish the latest firestore.rules, then try again.",
  };
  return messages[error.code] || error.message || "Authentication failed. Please try again.";
}

function startProjectListener() {
  if (unsubscribeProjects) unsubscribeProjects();
  projectGrid.innerHTML = '<div class="empty-state"><span class="empty-icon" aria-hidden="true">…</span><h3>Loading projects</h3><p>Connecting to the shared collection.</p></div>';
  connectionMessage.textContent = "Loading projects for your account…";

  unsubscribeProjects = onSnapshot(
    query(projectsCollection, orderBy("createdAt", "desc")),
    (snapshot) => {
      currentProjects = snapshot.docs.map((projectDocument) => ({
        id: projectDocument.id,
        ...projectDocument.data(),
      }));
      renderProjects(currentProjects);
      connectionMessage.textContent = "You are signed in. Only the verified admin account can manage projects.";
      connectionMessage.classList.remove("connection-error");
    },
    (error) => {
      console.error("Could not load projects from Firestore:", error);
      connectionMessage.textContent = "Could not load the project collection. Check the latest Firestore rules and your network connection.";
      connectionMessage.classList.add("connection-error");
      projectGrid.innerHTML = '<div class="empty-state"><span class="empty-icon" aria-hidden="true">!</span><h3>Projects unavailable</h3><p>Check that you are signed in and the Firestore rules are published.</p></div>';
    }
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
    showToast(`Admin access is limited to the verified ${ADMIN_EMAIL} account.`);
    return;
  }
  editingId = project ? project.id : null;
  projectForm.reset();
  projectForm.elements.icon.value = project ? project.icon : "✦";
  projectForm.elements.name.value = project ? project.name : "";
  projectForm.elements.description.value = project ? project.description : "";
  projectForm.elements.link.value = project ? project.link : "";
  resetImagePicker(project);
  document.querySelector("#dialog-title").innerHTML = `${project ? "Edit" : "Add"} a project<span class="heading-period">.</span>`;
  document.querySelector("#submit-label").textContent = project ? "Save changes" : "Add project";
  projectError.textContent = "";
  projectDialog.showModal();
  projectForm.elements.name.focus();
}

function closeProjectDialog() {
  projectDialog.close();
  editingId = null;
}

function setAuthMode(createAccount) {
  signingUp = createAccount;
  usernameField.hidden = !createAccount;
  authUsername.required = createAccount;
  document.querySelector("#auth-title").innerHTML = `${createAccount ? "Create an account" : "Sign in"}<span class="heading-period">.</span>`;
  document.querySelector("#auth-submit-label").textContent = createAccount ? "Create account" : "Sign in";
  document.querySelector("#auth-password").autocomplete = createAccount ? "new-password" : "current-password";
  document.querySelector("#auth-switch").textContent = createAccount ? "Already have an account? Sign in" : "Create a new account";
  document.querySelector("#auth-note").textContent = createAccount
    ? "Choose a unique username (3–20 letters, numbers, dots, underscores, or hyphens). Verify your email before signing in."
    : `Verify your email before viewing the collection. Admin project access belongs to ${ADMIN_EMAIL}.`;
  authError.textContent = "";
}

function openAuthDialog(createAccount = false) {
  setAuthMode(createAccount);
  authForm.reset();
  authDialog.showModal();
  if (createAccount) authUsername.focus();
  else document.querySelector("#auth-email").focus();
}

function closeAuthDialog() {
  authDialog.close();
  authError.textContent = "";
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
document.querySelector("#gate-signin").addEventListener("click", () => openAuthDialog(false));
document.querySelector("#gate-signup").addEventListener("click", () => openAuthDialog(true));

signoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    showFirebaseError(error, "Could not sign out");
  }
});
accountButton.addEventListener("click", () => {
  showToast(`Signed in as ${currentUser.displayName || currentUser.email}. Admin access is limited to the verified ${ADMIN_EMAIL} account.`);
});

document.querySelector("#close-dialog").addEventListener("click", closeProjectDialog);
document.querySelector("#cancel-dialog").addEventListener("click", closeProjectDialog);
projectDialog.addEventListener("click", (event) => {
  if (event.target === projectDialog) closeProjectDialog();
});
document.querySelector("#choose-image-button").addEventListener("click", () => projectImageFile.click());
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
      `${file.name} · optimized to ${result.width} × ${result.height}px`
    );
  } catch (error) {
    selectedImageData = "";
    projectImageFile.value = "";
    showImagePreview("", "Choose a JPG, PNG, GIF, or WebP image.");
    projectError.textContent = error.message || "Could not process this image.";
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
  showImagePreview(source, source ? "Using the image URL above." : "Enter a valid image URL or relative image path.");
});
clearImageButton.addEventListener("click", () => {
  selectedImageData = "";
  projectImageInput.value = "";
  projectImageFile.value = "";
  showImagePreview("", "No image selected. The project icon will be used.");
});
imagePreviewImage.addEventListener("error", () => {
  imagePreview.hidden = true;
  imageUploadStatus.textContent = "Could not preview this image. Check the URL or choose another image.";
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
    projectError.textContent = "Please enter a project name and description.";
    return;
  }
  if (!link) {
    projectError.textContent = "Enter a valid project URL beginning with http:// or https://.";
    return;
  }
  if (imageInput && !imageUrl) {
    projectError.textContent = "Enter a valid image URL or a relative image path such as image.png.";
    return;
  }
  if (image.length > 500000) {
    projectError.textContent = "This image is too large to save. Choose a smaller image.";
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
      await addDoc(projectsCollection, { ...project, createdAt: serverTimestamp() });
      showToast("Project added.");
    }
    closeProjectDialog();
  } catch (error) {
    projectError.textContent = error.code === "permission-denied"
      ? "Firebase denied this change. Check that the admin email is verified and the latest Firestore rules are published."
      : error.message || "Could not save this project.";
    console.error("Could not save project:", error);
  }
});

async function removeProject(id) {
  const project = currentProjects.find((item) => item.id === id);
  if (!isAdmin(currentUser) || !project || !window.confirm(`Remove "${project.name}" from your projects?`)) return;
  try {
    await deleteDoc(doc(db, "projects", id));
    showToast("Project removed.");
  } catch (error) {
    showFirebaseError(error, "Could not remove project");
  }
}

document.querySelector("#close-auth").addEventListener("click", closeAuthDialog);
authDialog.addEventListener("click", (event) => {
  if (event.target === authDialog) closeAuthDialog();
});
document.querySelector("#auth-switch").addEventListener("click", () => setAuthMode(!signingUp));
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document.querySelector("#auth-email").value.trim().toLowerCase();
  const password = document.querySelector("#auth-password").value;
  const username = authUsername.value.trim();
  authError.textContent = "";
  if (signingUp && !USERNAME_PATTERN.test(username)) {
    authError.textContent = "Use a username with 3–20 letters, numbers, dots, underscores, or hyphens.";
    return;
  }
  if (password.length < 6) {
    authError.textContent = "Password must be at least 6 characters.";
    return;
  }

  try {
    if (signingUp) {
      let credential;
      let usernameReserved = false;
      try {
        credential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(credential.user, { displayName: username });
        if (email !== ADMIN_EMAIL) {
          await reserveUsername(credential.user, username);
          usernameReserved = true;
        }
        await sendEmailVerification(credential.user);
        await signOut(auth);
        closeAuthDialog();
        showGate("Account created. Verify your email, then sign in to view the projects. Your admin username will be reserved after verification.");
        return;
      } catch (error) {
        if (credential && !usernameReserved) {
          try {
            await deleteUser(credential.user);
          } catch (cleanupError) {
            console.error("Could not remove account after signup failed:", cleanupError);
            authError.textContent = "The account was created but its unique username could not be saved. Check Firestore rules, then contact the site admin.";
            return;
          }
        } else if (credential && usernameReserved) {
          try {
            await signOut(auth);
          } catch (signoutError) {
            console.error("Could not sign out after signup:", signoutError);
          }
          authError.textContent = "Your account and username were created, but email verification could not be sent. Sign in to request another verification email.";
          return;
        }
        throw error;
      }
    }

    const credential = await signInWithEmailAndPassword(auth, email, password);
    if (!credential.user.emailVerified) {
      await sendEmailVerification(credential.user);
      await signOut(auth);
      closeAuthDialog();
      showGate("Verify the email link we sent, then sign in again.");
      return;
    }
    await ensureUsernameReserved(credential.user);
    closeAuthDialog();
    showToast(isAdmin(credential.user)
      ? "Welcome, Rayden. Admin access is active."
      : `Signed in. Project management is limited to ${ADMIN_EMAIL}.`);
  } catch (error) {
    console.error("Authentication failed:", error);
    authError.textContent = friendlyAuthError(error);
  }
});

document.querySelector("#year").textContent = new Date().getFullYear();

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  stopProjectListener();

  if (!user) {
    showGate("Sign in or create an account to see the project collection.");
    return;
  }
  if (!user.emailVerified) {
    showGate("Verify your email before signing in to view the collection.");
    return;
  }

  try {
    await ensureUsernameReserved(user);
  } catch (error) {
    console.error("Could not verify the account username:", error);
    showGate(friendlyAuthError(error));
    return;
  }

  if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
  showHub(user);

  if (isAdmin(user)) {
    try {
      await seedStarterProject();
    } catch (error) {
      console.error("Could not initialize the starter project:", error);
      showToast("Could not initialize Math Solver++. Check that the latest Firestore rules are published.");
    }
  }
  if (auth.currentUser && auth.currentUser.uid === user.uid) startProjectListener();
});
