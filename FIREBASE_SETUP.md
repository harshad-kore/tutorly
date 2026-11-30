# Firebase & Backend Setup Guide for Tutorly

Tutorly uses **Firebase Authentication**, **Cloud Firestore**, and **Firebase Storage** for secure, multi-user cloud persistence and strict 3-role access control (`admin`, `student`, `parent`).

---

## 1. Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com) and click **Create a project**.
2. Register a **Web app** (`</>`) in Project Settings and copy the config values.
3. Enable **Authentication** → Sign-in method → **Email/Password**.
4. Create **Firestore Database** and **Storage**.

## 2. Configure Environment Variables
Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

# Deployed Cloud Functions base URL for Email OTP (see step 5)
VITE_OTP_API_URL=https://us-central1-<project-id>.cloudfunctions.net
```

## 3. Deploy Security Rules
The repository includes production security rules in `firestore.rules` and `storage.rules`:
- **Admin**: Full read/write across all collections, user approvals, and parent-child linking.
- **Student**: Must verify email via OTP and be approved by Admin. Can read only their own profile, marksheets, and study materials matching their exact `grade` and `board`.
- **Parent**: Must verify email via OTP and be approved & linked to child(ren) by Admin. Can read linked child(ren)'s profile, attendance, marksheets, and feedback, plus submit feedback.

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules,storage
```

## 4. One-Time Backend Admin Setup
Admin self-registration is intentionally disabled in the UI. Provision the single Admin account once from the backend using a Firebase service account key:

```bash
npm install firebase-admin --no-save
set GOOGLE_APPLICATION_CREDENTIALS=path\to\serviceAccountKey.json
node scripts/setup-admin.mjs admin@yourdomain.com "StrongPassword123" "Tutor Name"
```

## 5. Deploy Email OTP Cloud Functions
Server-side OTP endpoints live in `functions/index.js` (`sendOtp`, `verifyOtp`):

```bash
cd functions
npm install
cd ..
npx firebase-tools deploy --only functions
```

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in your Cloud Functions environment/secrets, and set `VITE_OTP_API_URL` in `.env`. (Alternatively, configure `VITE_EMAILJS_*` variables for EmailJS delivery.)

---

## Local Preview Mode (When `.env` Is Not Configured)
If `.env` is absent, Tutorly uses the local storage backend adapter so you can develop and test the entire registration, OTP verification, Admin approval, and parent-child linking workflow locally:
- **Backend-provisioned Admin credentials:** `admin@tutorly.app` / `Admin@123`
- **OTP delivery:** When no external OTP endpoint or EmailJS key is configured, an in-app preview email notice displays the dispatched 6-digit OTP for verification testing.
