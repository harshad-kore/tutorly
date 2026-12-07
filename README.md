# Tutorly

A mobile-first, PWA-ready web application built for private and freelancing tutors to manage students, attendance, test marksheets, study materials, and parent communication — backed by Firebase Authentication, Cloud Firestore, and Firebase Storage with strict role-based access control.

---

## Core Features

### Role-Based Access Control (3 Roles)
- **Admin (Tutor)** *(provisioned once from the backend via [scripts/setup-admin.mjs](scripts/setup-admin.mjs))*:
  - Full access to student profiles, daily attendance, test marksheets, study materials, parent feedback, and user management.
  - **User Approval & Linking:** Review OTP-verified Student and Parent registrations, approve/reject accounts, create/link student profiles, and link parents to one or more children.
- **Student** *(self-registers on `/login` with email OTP verification + Admin approval)*:
  - View their own grade summary and test marksheets.
  - Browse and download study materials scoped strictly to their assigned grade and board (e.g., Grade 5 · CBSE).
- **Parent** *(self-registers on `/login` with email OTP verification + Admin approval & child linking)*:
  - View their linked child's dashboard (average test score, attendance rate, latest grades).
  - **Child Attendance Dashboard:** Filter attendance by any date range (`All Time`, `This Month`, `Last 30 Days`, `Last 7 Days`, or custom `From` / `To` dates) with segmented distribution stats, a visual session bar strip, and status filters (`Present`, `Late`, `Absent`).
  - Submit concerns, feedback, or appreciation and track tutor responses.

### Tutor Management Modules
1. **Student Management** — Add, search, edit, and delete student profiles (grade, board, subjects, parent/guardian contact info, address, notes).
2. **Attendance Tracking** — Date navigation, per-student `Present` / `Absent` / `Late` toggles, and `All Present` / `All Absent` bulk actions.
3. **Multiple Test Marksheets** — Record multiple test scores per student with automatic percentage & letter grade calculation, progress bars, remarks, and student/subject filtering.
4. **Parent Portal** — Filter feedback by status (`All`, `Open`, `Resolved`), reply inline, and mark concerns resolved.
5. **Study Materials** — Upload files (up to `10 MB` with Firebase Storage, `2 MB` in Local Preview mode) organized by board (`CBSE`, `ICSE`, `State`, `IB`, `Other`), grade (`1`–`12`), and subject.

---

## Mobile-First & PWA Architecture
- **Responsive Mobile-First UI:** Optimized for `375px–430px` mobile viewports with `>= 44×44px` tap targets, floating capsule bottom navigation, bottom-sheet modals, safe-area inset padding (`env(safe-area-inset-*)`), and clean desktop scaling (`max-w-3xl` layout).
- **PWA Ready:** Includes [public/manifest.json](public/manifest.json) (`display: standalone`), PNG/SVG icons, and [public/sw.js](public/sw.js) with offline navigation fallback.
- **Decoupled Data Layer:** Auth ([src/api/auth.ts](src/api/auth.ts)), Firestore ([src/api/firestore.ts](src/api/firestore.ts)), file storage ([src/api/file-storage.ts](src/api/file-storage.ts)), and OTP verification ([src/api/otp.ts](src/api/otp.ts)) are isolated from UI components and Zustand state ([src/store/useStore.ts](src/store/useStore.ts)), making it straightforward to swap backends or wrap with Capacitor.
- **Web-Safe Fallbacks:** Includes a pure JS SHA-256 fallback and RFC 4122 UUID fallback so OTP verification and record creation work even on non-HTTPS local LAN IP testing (`http://<local-ip>:3000`).

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | React 18 + TypeScript |
| Build Tool | Vite 5 |
| Styling | Tailwind CSS 3.4 |
| State Management | Zustand |
| Routing | React Router 6 |
| Backend & Auth | Firebase 13 (Auth, Cloud Firestore, Storage, Cloud Functions) |
| Email OTP Options | Firebase Cloud Functions (`nodemailer`) or EmailJS |
| Icons & Dates | Lucide React, `date-fns` |

---

## Project Structure

```text
├── functions/              # Firebase Cloud Functions (sendOtp, verifyOtp)
├── public/                 # PWA manifest, service worker, app icons
├── scripts/
│   └── setup-admin.mjs     # One-time backend Admin provisioning script
├── src/
│   ├── api/                # Decoupled auth, Firestore, storage, OTP, local adapter
│   ├── components/         # Layout, Modal, EmptyState, ProtectedRoute
│   ├── config/             # Firebase initialization (supports named databases)
│   ├── hooks/              # Role & auth helpers (useAuth)
│   ├── pages/              # Dashboard, Students, Attendance, ParentAttendance,
│   │                       # Marksheets, ParentPortal, StudyMaterials,
│   │                       # ManageUsers, Login, PendingApproval, MoreMenu
│   ├── store/              # Zustand store with role-scoped data loading
│   ├── types/              # TypeScript domain & auth models
│   └── utils/              # Date, grading, attendance summary, and ID helpers
├── firestore.rules         # Server-side RBAC rules for Firestore
├── storage.rules           # Server-side RBAC rules for Firebase Storage
├── firebase.json           # Firebase rules configuration
├── .env.example            # Environment variable template
└── FIREBASE_SETUP.md       # Detailed Firebase & OTP setup guide
```

---

## Getting Started

### 1. Install Dependencies
```powershell
npm install
```

### 2. Configure Environment (Optional for Local Preview)
Copy `.env.example` to `.env` and fill in your Firebase web config and OTP provider settings:
```powershell
Copy-Item .env.example .env
```

- **With Firebase:** Add your `VITE_FIREBASE_*` keys (set `VITE_FIREBASE_DATABASE_ID` if using a named Firestore database) plus either `VITE_OTP_API_URL` (Cloud Functions) or `VITE_EMAILJS_*` (EmailJS). See [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for deploying [firestore.rules](firestore.rules), [storage.rules](storage.rules), and provisioning the one-time Admin account with [scripts/setup-admin.mjs](scripts/setup-admin.mjs).
- **Without `.env` (Local Preview Mode):** When Firebase keys are absent, Tutorly falls back to browser `localStorage` via [src/api/local-backend.ts](src/api/local-backend.ts), provisions a single local Admin (`admin@tutorly.app` / `Admin@123`), and surfaces preview OTP codes in-app for testing.

### 3. Run Locally
```powershell
npm run dev       # Starts Vite dev server at http://localhost:3000
npm run build     # Typechecks (tsc -b) and builds production bundle to dist/
npm run preview   # Serves production build locally
```

---

## Security Rules Summary
- Unauthenticated users cannot read or write domain collections.
- Self-registered `student` and `parent` accounts require `emailVerified == true` and start with `approvalStatus == 'pending'` and `linkedStudentIds == []` (enforced by [firestore.rules](firestore.rules)).
- Only an approved `admin` can approve/reject users, link students or children, and create/edit/delete students, attendance, marksheets, or study materials.
