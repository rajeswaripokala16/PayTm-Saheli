import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LanguageProvider } from "./context/LanguageContext";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import AssistantPage from "./pages/AssistantPage";
import TransactionsPage from "./pages/TransactionsPage";
import IncomeExpensesPage from "./pages/IncomeExpensesPage";
import SavingsPlannerPage from "./pages/SavingsPlannerPage";
import CreditReadinessPage from "./pages/CreditReadinessPage";
import InsurancePage from "./pages/InsurancePage";
import FraudAlertsPage from "./pages/FraudAlertsPage";
import GrievancePage from "./pages/GrievancePage";
import NotificationsPage from "./pages/NotificationsPage";
import ProfilePage from "./pages/ProfilePage";
import SettingsPage from "./pages/SettingsPage";

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/income-expenses" element={<IncomeExpensesPage />} />
              <Route path="/savings" element={<SavingsPlannerPage />} />
              <Route path="/credit-readiness" element={<CreditReadinessPage />} />
              <Route path="/insurance" element={<InsurancePage />} />
              <Route path="/fraud-alerts" element={<FraudAlertsPage />} />
              <Route path="/grievance" element={<GrievancePage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
