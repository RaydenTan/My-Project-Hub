# My Project Hub setup

My Project Hub is a static HTML, CSS, and JavaScript site. Firebase Authentication
and Cloud Firestore provide sign-in and the shared project collection; the site
does not need a frontend framework or a service-account key.

## Firebase

1. In the `my-project-hub-d6571` Firebase project, enable **Google** under
   **Authentication → Sign-in method**. The first successful Google sign-in
   creates the Firebase Authentication account.
2. Create a **Cloud Firestore** database.
3. Publish the rules from `firestore.rules`. Signed-in users can read projects;
   only the verified `testing856856@gmail.com` Google account can add, edit, or
   remove them. Project categories are `web`, `app`, and `game`.
4. Add the website host under **Authentication → Settings → Authorized
   domains**. For local testing, add `localhost` and `127.0.0.1`.
5. Visitors use **Continue with Google** to sign in or create an account. The
   app allows personal Gmail accounts and verified Google accounts in the
   `student.tenby.edu.my` domain. Only signed-in users from those domains can
   view the collection. Existing email/password accounts can be linked to
   Google once from the sign-in dialog.
6. On the admin account's first sign-in, the site adds Math Solver++ if it is
   not already present. Uploaded images are resized and compressed before being
   stored in Firestore; Cloud Storage is not required.

The Firebase web configuration in `app.js` identifies the public Firebase
project; it is not a service-account credential. Never put a service-account
key in this site. Google and Firebase Authentication handle Google-account
passwords; this site does not store them in Firestore.

To use a relative image file instead of uploading one, place it in the project
root or `public/` and enter its path, such as `box.png` or `public/my-icon.png`.
Review external project links before opening them. Brand names identify their
respective services; trademarks belong to their owners.

The app tiles use official HTTPS links. Phones and tablets may open an installed
app when its platform supports that service's universal links; otherwise the
official website opens. A webpage cannot reliably detect or force-launch every
installed app.

## Run locally

Install Node.js 20 or newer. In the project folder run:

```sh
npm run dev
```

Open [http://localhost:5500](http://localhost:5500). Firebase sign-in will not
work by opening `index.html` directly with a `file://` URL.

Build the static site with:

```sh
npm run build
```

The deployable files are copied into `dist/`.

## GitHub Pages

In the repository, choose **Settings → Pages → Build and deployment → Source →
GitHub Actions**. The workflow at `.github/workflows/deploy.yml` copies the
static files into `dist/` and deploys them on pushes to `main` or `master` (or
when manually started from Actions). Relative asset paths work on the
repository's GitHub Pages URL.
