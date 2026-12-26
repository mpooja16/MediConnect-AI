import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';

import ProtectedRoute from './ProtectedRoute';
import RoleBasedRoute from './RoleBasedRoute';
import DashboardLayout from '../components/layout/DashboardLayout';
import AuthLayout from '../components/layout/AuthLayout';
import FullPageSpinner from '../components/common/FullPageSpinner';

// Lazy-loaded — each portal's bundle only downloads when actually navigated to,
// meaning a patient's browser never fetches the admin portal's JS at all.
const LandingPage = lazy(() => import('../features/landing/LandingPage'));
const LoginPage = lazy(() => import('../features/auth/LoginPage'));
const RegisterPage = lazy(() => import('../features/auth/RegisterPage'));

const PatientDashboard = lazy(() => import('../features/patient/PatientDashboard'));
const BookAppointment = lazy(() => import('../features/patient/BookAppointment'));
const MedicalRecords = lazy(() => import('../features/patient/MedicalRecords'));

const DoctorDashboard = lazy(() => import('../features/doctor/DoctorDashboard'));
const ScheduleManager = lazy(() => import('../features/doctor/ScheduleManager'));

const AdminDashboard = lazy(() => import('../features/admin/AdminDashboard'));
const UserManagement = lazy(() => import('../features/admin/UserManagement'));

const Unauthorized = lazy(() => import('../features/misc/Unauthorized'));
const NotFound = lazy(() => import('../features/misc/NotFound'));

const AppRouter = () => (
  <BrowserRouter>
    <Suspense fallback={<FullPageSpinner />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            {/* Patient portal */}
            <Route element={<RoleBasedRoute allowedRoles={['patient']} />}>
              <Route path="/patient/dashboard" element={<PatientDashboard />} />
              <Route path="/patient/book-appointment" element={<BookAppointment />} />
              <Route path="/patient/medical-records" element={<MedicalRecords />} />
            </Route>

            {/* Doctor portal */}
            <Route element={<RoleBasedRoute allowedRoles={['doctor']} />}>
              <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
              <Route path="/doctor/schedule" element={<ScheduleManager />} />
            </Route>

            {/* Admin portal */}
            <Route element={<RoleBasedRoute allowedRoles={['admin']} />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<UserManagement />} />
            </Route>
          </Route>
        </Route>

        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </BrowserRouter>
);

export default AppRouter;