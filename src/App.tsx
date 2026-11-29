import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './utils/auth';
import { initializeLocalDatabase } from './db/localDb';
import { rebuildSearchIndexes } from './db/searchIndex';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PrescriptionBuilder } from './pages/PrescriptionBuilder';
import { CompounderDesk } from './pages/CompounderDesk';
import { PublicBooking } from './pages/PublicBooking';
import { WaitingRoomTV } from './pages/WaitingRoomTV';
import { PrintCalibrator } from './pages/PrintCalibrator';
import { Login } from './pages/Login';

export const App: React.FC = () => {
  useEffect(() => {
    void initializeLocalDatabase().then(() => rebuildSearchIndexes());
  }, []);

  return (
    <AuthProvider>
      <Routes>
        {/* Mandatory Login Gate at Root */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Navigate to="/" replace />} />

        {/* Doctor Clinical Prescription Desk */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['doctor', 'admin']}>
              <PrescriptionBuilder />
            </ProtectedRoute>
          }
        />

        {/* Compounder / Assistant Queue Desk */}
        <Route
          path="/compounder"
          element={
            <ProtectedRoute allowedRoles={['compounder', 'doctor', 'admin']}>
              <CompounderDesk />
            </ProtectedRoute>
          }
        />

        {/* Print Margin Calibrator */}
        <Route
          path="/calibrator"
          element={
            <ProtectedRoute allowedRoles={['admin', 'doctor']}>
              <PrintCalibrator />
            </ProtectedRoute>
          }
        />

        {/* Public & Display Pages */}
        <Route path="/booking" element={<PublicBooking />} />
        <Route path="/waiting-tv" element={<WaitingRoomTV />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
};

export default App;
