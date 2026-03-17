import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/hooks/useAuth'
import { Layout } from '@/components/Layout'
import { LoginPage } from '@/app/login/LoginPage'
import { DashboardPage } from '@/app/dashboard/DashboardPage'
import { StudentListPage } from '@/app/student/StudentListPage'
import { StudentImportPage } from '@/app/student/StudentImportPage'
import { StudentEditPage } from '@/app/student/StudentEditPage'
import { StudentQuestionnairePage } from '@/app/student/StudentQuestionnairePage'
import { TeamPage } from '@/app/team/TeamPage'
import { SystemSettingPage } from '@/app/system/SystemSettingPage'
import { SystemQuestionnairePage } from '@/app/system/SystemQuestionnairePage'
import { SystemResetPage } from '@/app/system/SystemResetPage'
import { SystemAnnouncementsPage } from '@/app/system/SystemAnnouncementsPage'

function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center">加载中...</div>
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

function GuestOnly({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center">加载中...</div>
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route
            path="/login"
            element={
              <GuestOnly>
                <LoginPage />
              </GuestOnly>
            }
          />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/student" element={<StudentListPage />} />
            <Route path="/student/import" element={<StudentImportPage />} />
            <Route path="/student/:id/edit" element={<StudentEditPage />} />
            <Route path="/student/:id/questionnaire" element={<StudentQuestionnairePage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/system/setting" element={<SystemSettingPage />} />
            <Route path="/system/announcements" element={<SystemAnnouncementsPage />} />
            <Route path="/system/questionnaire" element={<SystemQuestionnairePage />} />
            <Route path="/system/reset" element={<SystemResetPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
