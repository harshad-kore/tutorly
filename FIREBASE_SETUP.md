# Firebase Setup Guide for Tutorly

Tutorly uses **Firebase Authentication**, **Cloud Firestore**, and **Firebase Storage** for secure, multi-user cloud persistence and role-based access control (`admin`, `student`, `parent`).

> If `.env` is not configured, Tutorly automatically boots in **Local Preview Mode** (using `localStorage`) so you can explore the UI and test all 3 roles immediately.

---

## 1. Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com) and click **Create a project**.
2. Register a **Web app** (`</>`) in Project Settings and copy the config values.

## 2. Enable Services
1. **Authentication** → Sign-in method → Enable **Email/Password**.
2. **Firestore Database** → Create database (production mode recommended).
3. **Storage** → Get started (production mode recommended).

## 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Firebase web config:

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
```

## 4. Deploy Security Rules
The repository includes production security rules in `firestore.rules` and `storage.rules`:
- **Admin**: Full read/write across all collections and Storage.
- **Student**: Read-only access to their own student profile, their own marksheets, and study materials matching their exact `grade` and `board`.
- **Parent**: Read access to their linked child(ren)'s profile, attendance, marksheets, and feedback, plus permission to submit feedback for their linked child(ren).

Deploy them using Firebase CLI (or paste into the Firebase Console Rules tab):

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules,storage
```

## 5. First-Time Login
1. Start the app (`npm run dev`).
2. Click **Set up admin account** to create the first Tutor/Admin login.
3. Add students under **Students**, then open **More → Manage Users** to create Student and Parent logins linked to those students.
