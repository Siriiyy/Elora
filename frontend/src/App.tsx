
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Dashboard from './pages/Dashboard'
import FeaturePage from './pages/FeaturePage'
import Nutrition from './pages/Nutrition'
import Routine from './pages/Routine'
import StudyPlanner from './pages/StudyPlanner'
import Activity from './pages/Activity'
import Sleep from './pages/Sleep'
import AI from './pages/AI'
import Analytics from './pages/Analytics'
import Auth from './pages/Auth'
import Profile from './pages/Profile'

// Protect pages that require login
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = sessionStorage.getItem('token')

  return token ? <>{children}</> : <Navigate to="/auth" replace />
}

// Prevent logged-in users from returning to login
function PublicRoute() {
  const token = sessionStorage.getItem('token')

  return token
    ? <Navigate to="/" replace />
    : <Auth />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Login and Register */}
        <Route path="/auth" element={<PublicRoute />} />

        {/* Dashboard */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* User Profile */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Nutrition */}
        <Route
          path="/nutrition"
          element={
            <ProtectedRoute>
              <Nutrition />
            </ProtectedRoute>
          }
        />

        {/* Daily Routine */}
        <Route
          path="/routine"
          element={
            <ProtectedRoute>
              <Routine />
            </ProtectedRoute>
          }
        />

        {/* Study Planner */}
        <Route
          path="/study"
          element={
            <ProtectedRoute>
              <StudyPlanner />
            </ProtectedRoute>
          }
        />

        {/* Activity */}
        <Route
          path="/activity"
          element={
            <ProtectedRoute>
              <Activity />
            </ProtectedRoute>
          }
        />

        {/* Sleep */}
        <Route
          path="/sleep"
          element={
            <ProtectedRoute>
              <Sleep />
            </ProtectedRoute>
          }
        />

        {/* Elora AI */}
        <Route
          path="/ai"
          element={
            <ProtectedRoute>
              <AI />
            </ProtectedRoute>
          }
        />

        {/* Analytics */}
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <Analytics />
            </ProtectedRoute>
          }
        />

        {/* Other feature pages */}
        <Route
          path="/:section"
          element={
            <ProtectedRoute>
              <FeaturePage />
            </ProtectedRoute>
          }
        />

        {/* Invalid URLs */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  )
}

export default App


