import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { DashboardPage } from '../pages/DashboardPage';
import { CoursesPage } from '../pages/CoursesPage';
import { LoginPage } from '../pages/LoginPage';
import { InstructorRoutes } from '../modules/instructor/routes/InstructorRoutes';

function MainLayoutOutlet({ health, loading, error }) {
  return (
    <MainLayout health={health} loading={loading} error={error}>
      <Outlet />
    </MainLayout>
  );
}

export function AppRoutes({ health, loading, error }) {
  return (
    <Routes>
      <Route element={<MainLayoutOutlet health={health} loading={loading} error={error} />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route path="/instructor/*" element={<InstructorRoutes />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
