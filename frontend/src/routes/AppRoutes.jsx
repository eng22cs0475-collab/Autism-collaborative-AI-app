import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from '../auth/Login';
import LandingPage from '../pages/LandingPage';
import AdminDashboard from '../dashboards/AdminDashboard';
import DoctorDashboard from '../dashboards/DoctorDashboard';
import ParentDashboard from '../dashboards/ParentDashboard';
import PatientDashboard from '../dashboards/PatientDashboard';
import PatientDetails from '../dashboards/PatientDetails';
import DoctorProgressReport from '../dashboards/DoctorProgressReport';
import SymptomTracker from '../dashboards/SymptomTracker';
import ComparisonView from '../dashboards/ComparisonView';
import MedicalReports from '../dashboards/MedicalReports';
import ClinicalInsights from '../dashboards/ClinicalInsights';
import MedicalFiles from '../dashboards/MedicalFiles';
import { useAuth } from '../context/AuthContext';
import RegisterSelect from '../auth/RegisterSelect';
import RegisterDoctor from '../auth/RegisterDoctor';
import RegisterParent from '../auth/RegisterParent';
import RegisterPatient from '../auth/RegisterPatient';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user } = useAuth();

    if (!user) return <Navigate to="/login" />;
    if (allowedRoles && !allowedRoles.includes(user?.role)) return <Navigate to="/" />;

    return children;
};

const AppRoutes = () => {
    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<RegisterSelect />} />
            <Route path="/register/doctor" element={<RegisterDoctor />} />
            <Route path="/register/parent" element={<RegisterParent />} />
            <Route path="/register/patient" element={<RegisterPatient />} />

            <Route path="/admin/*" element={
                <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                </ProtectedRoute>
            } />

            <Route path="/doctor/*" element={
                <ProtectedRoute allowedRoles={['doctor']}>
                    <DoctorDashboard />
                </ProtectedRoute>
            } />

            <Route path="/parent/*" element={
                <ProtectedRoute allowedRoles={['parent', 'doctor']}>
                    <ParentDashboard />
                </ProtectedRoute>
            } />
            <Route path="/parent/medical-files" element={
                <ProtectedRoute allowedRoles={['parent']}>
                    <MedicalFiles />
                </ProtectedRoute>
            } />

            <Route path="/patient/*" element={
                <ProtectedRoute allowedRoles={['patient']}>
                    <PatientDashboard />
                </ProtectedRoute>
            } />

            <Route path="/patient-details/:patientId" element={
                <ProtectedRoute allowedRoles={['doctor']}>
                    <PatientDetails />
                </ProtectedRoute>
            } />

            <Route path="/doctor/patient/:patientId/progress-reports" element={
                <ProtectedRoute allowedRoles={['doctor']}>
                    <DoctorProgressReport />
                </ProtectedRoute>
            } />

            <Route path="/doctor/patient/:patientId/symptom-tracker" element={
                <ProtectedRoute allowedRoles={['doctor']}>
                    <SymptomTracker />
                </ProtectedRoute>
            } />
            <Route path="/doctor/patient/:patientId/comparison" element={
                <ProtectedRoute allowedRoles={['doctor']}>
                    <ComparisonView />
                </ProtectedRoute>
            } />
            <Route path="/doctor/patient/:patientId/medical-reports" element={
                <ProtectedRoute allowedRoles={['doctor']}>
                    <MedicalReports />
                </ProtectedRoute>
            } />
            <Route path="/doctor/patient/:patientId/clinical-insights" element={
                <ProtectedRoute allowedRoles={['doctor']}>
                    <ClinicalInsights />
                </ProtectedRoute>
            } />
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
};

export default AppRoutes;
