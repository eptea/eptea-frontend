import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "../layouts/ProtectedRoute";

// --- AUTH & USER ---
import Login from "../features/auth/Login";
import Profile from "../features/auth/Profile";
import ChangePassword from "../features/auth/ChangePassword";
import CompleteProfile from "../features/auth/CompleteProfile";
import ResetPassword from "../features/auth/ResetPassword";
import VerifyEmail from "../features/auth/VerifyEmail";
import StaffList from "../features/users/StaffList";

// --- ACADEMIC STRUCTURE ---
import CourseManagement from "../features/planning/CourseManagement";
import ClassDetail from "../features/planning/ClassDetail";
import SubjectManagement from "../features/planning/SubjectManagement";
import ManageAssignments from "../features/planning/ManageAssignments";
import CourseDetail from "../features/planning/CourseDetail";

// --- STUDENT & PEDAGOGICAL ---
import StudentList from "../features/users/StudentList";
import StudentDossie from "../features/planning/StudentDossie";
import SubjectStudents from "../features/planning/SubjectStudents";
import TeacherPendingStudents from "../features/planning/TeacherPendingStudents";
import UnmonitoredStudents from "../features/planning/UnmonitoredStudents";

// --- DASHBOARD & ADMIN GLOBAL ---
import Dashboard from "../pages/Dashboard";
import InstitutionList from "../features/admin/InstitutionList";
import CreateInstitution from "../features/institutions/CreateInstitution";

import EducationalGames from "../features/planning/EducationalGames";
import StudentsWithoutSubjects from "../features/planning/StudentsWithoutSubjects";

export const AppRoutes = () => (
  <Routes>
    {/* Rota Pública */}
    <Route path="/" element={<Login />} />
    <Route path="/reset-password" element={<ResetPassword />} />
    <Route path="/verify-email" element={<VerifyEmail />} />

    {/* Rotas Protegidas — Qualquer usuário autenticado */}
    <Route element={<ProtectedRoute />}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/change-password" element={<ChangePassword />} />
      <Route path="/complete-profile" element={<CompleteProfile />} />
      <Route path="/games" element={<EducationalGames />} />
    </Route>

    {/* Rotas — Superuser */}
    <Route element={<ProtectedRoute allowedRoles={["superuser"]} />}>
      <Route path="/institutions" element={<InstitutionList />} />
      <Route path="/create-institution" element={<CreateInstitution />} />
    </Route>

    {/* Rotas — Gestão e AEE */}
    <Route element={<ProtectedRoute allowedRoles={["management", "aee", "superuser"]} />}>
      <Route path="/subjects" element={<SubjectManagement />} />
      <Route path="/manage-assignments" element={<ManageAssignments />} />
      <Route path="/staff" element={<StaffList />} />
      <Route path="/students" element={<StudentList />} />
      <Route path="/students-without-subjects" element={<StudentsWithoutSubjects />} />
    </Route>

    {/* Rotas — Fluxo Acadêmico, Pendências e Dossiê (Professor, AEE e Gestão) */}
    <Route element={<ProtectedRoute allowedRoles={["teacher", "aee", "management", "superuser"]} />}>
      <Route path="/my-pending-students" element={<TeacherPendingStudents />} />
      <Route path="/unmonitored-students" element={<UnmonitoredStudents />} />
      <Route path="/courses" element={<CourseManagement />} />
      <Route path="/courses/:courseId/classes" element={<CourseDetail />} />
      <Route path="/classes/:id" element={<ClassDetail />} />
      <Route path="/classes/:classId/subject/:subjectId" element={<SubjectStudents />} />
      <Route path="/students/:id/dossie" element={<StudentDossie />} />
    </Route>

    {/* Fallback */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);