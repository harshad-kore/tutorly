import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { useStore } from './store/useStore';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import StudentForm from './pages/StudentForm';
import Attendance from './pages/Attendance';
import Marksheets from './pages/Marksheets';
import MarksheetForm from './pages/MarksheetForm';
import ParentPortal from './pages/ParentPortal';
import StudyMaterials from './pages/StudyMaterials';
import MoreMenu from './pages/MoreMenu';

export default function App() {
  const loadAll = useStore((s) => s.loadAll);
  useEffect(() => { loadAll(); }, [loadAll]);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="students/new" element={<StudentForm />} />
          <Route path="students/:id" element={<StudentForm />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="tests" element={<Marksheets />} />
          <Route path="tests/new" element={<MarksheetForm />} />
          <Route path="parents" element={<ParentPortal />} />
          <Route path="materials" element={<StudyMaterials />} />
          <Route path="more" element={<MoreMenu />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
