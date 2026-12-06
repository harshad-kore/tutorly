import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './store/useStore';
import { useAuth } from './hooks/useAuth';
import { onAuth, fetchUserProfile, signOutUser, waitForPendingRegistration } from './api/auth';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import PendingApproval from './pages/PendingApproval';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import StudentForm from './pages/StudentForm';
import Attendance from './pages/Attendance';
import ParentAttendance from './pages/ParentAttendance';
import Marksheets from './pages/Marksheets';
import MarksheetForm from './pages/MarksheetForm';
import ParentPortal from './pages/ParentPortal';
import StudyMaterials from './pages/StudyMaterials';
import MoreMenu from './pages/MoreMenu';
import ManageUsers from './pages/ManageUsers';

function AttendanceRoute() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Attendance /> : <ParentAttendance />;
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { setUser, setAuthLoading, clearData } = useStore();

  useEffect(() => {
    const unsub = onAuth(async (sessionUser) => {
      const inflight = waitForPendingRegistration();
      if (inflight) {
        await inflight;
      }
      if (sessionUser) {
        try {
          const profile = await fetchUserProfile(sessionUser.uid);
          if (profile) {
            setUser(profile);
            setAuthLoading(false);
            if (profile.approvalStatus === 'approved') {
              useStore.getState().loadData();
            }
          } else {
            await signOutUser();
            clearData();
            setUser(null);
            setAuthLoading(false);
          }
        } catch (err) {
          console.error('AuthGate profile load failed:', err);
          clearData();
          setUser(null);
          setAuthLoading(false);
        }
      } else {
        clearData();
        setUser(null);
        setAuthLoading(false);
      }
    });
    return unsub;
  }, [setUser, setAuthLoading, clearData]);

  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthGate>
        <Routes>
          {/* public / pending */}
          <Route path="/login" element={<Login />} />
          <Route path="/pending" element={<PendingApproval />} />

          {/* protected (requires approved user) */}
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />

            {/* admin-only */}
            <Route path="students" element={<ProtectedRoute roles={['admin']}><Students /></ProtectedRoute>} />
            <Route path="students/new" element={<ProtectedRoute roles={['admin']}><StudentForm /></ProtectedRoute>} />
            <Route path="students/:id" element={<ProtectedRoute roles={['admin']}><StudentForm /></ProtectedRoute>} />
            <Route path="attendance" element={<ProtectedRoute roles={['admin', 'parent']}><AttendanceRoute /></ProtectedRoute>} />
            <Route path="tests/new" element={<ProtectedRoute roles={['admin']}><MarksheetForm /></ProtectedRoute>} />
            <Route path="manage-users" element={<ProtectedRoute roles={['admin']}><ManageUsers /></ProtectedRoute>} />
            <Route path="more" element={<ProtectedRoute roles={['admin']}><MoreMenu /></ProtectedRoute>} />

            {/* admin + student + parent */}
            <Route path="tests" element={<Marksheets />} />

            {/* admin + parent */}
            <Route path="parents" element={<ProtectedRoute roles={['admin', 'parent']}><ParentPortal /></ProtectedRoute>} />

            {/* admin + student */}
            <Route path="materials" element={<ProtectedRoute roles={['admin', 'student']}><StudyMaterials /></ProtectedRoute>} />
          </Route>

          {/* fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthGate>
    </BrowserRouter>
  );
}
