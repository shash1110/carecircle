import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DataProvider } from './store/DataContext';
import { SettingsProvider, useSettings } from './store/SettingsContext';
import { ToastProvider } from './store/ToastContext';
import { SOSProvider } from './components/SOS';
import { AppLayout } from './components/Layout';
import Welcome from './pages/Welcome';
import FamilyDashboard from './pages/FamilyDashboard';
import ElderDashboard from './pages/ElderDashboard';
import CoordinatorDashboard from './pages/CoordinatorDashboard';
import EmergencyContacts from './pages/EmergencyContacts';
import DoctorMedical from './pages/DoctorMedical';
import Medications from './pages/Medications';
import Caregivers from './pages/Caregivers';
import Appointments from './pages/Appointments';
import Wellbeing from './pages/Wellbeing';
import FamilyConnect from './pages/FamilyConnect';
import SafetyCentre from './pages/SafetyCentre';
import Notifications from './pages/Notifications';
import Assistant from './pages/Assistant';
import Plans from './pages/Plans';
import Settings from './pages/Settings';
import Reports from './pages/Reports';
import ServiceRequests from './pages/ServiceRequests';
import ElderProfiles from './pages/ElderProfiles';
import NotFound from './pages/NotFound';

function Home() {
  const { role } = useSettings();
  if (role === 'elder') return <ElderDashboard />;
  if (role === 'coordinator') return <CoordinatorDashboard />;
  return <FamilyDashboard />;
}

function CoordinatorOnly({ children }: { children: JSX.Element }) {
  const { role } = useSettings();
  return role === 'coordinator' ? children : <Navigate to="/" replace />;
}

function Shell() {
  const { signedIn } = useSettings();
  if (!signedIn) return <Welcome />;
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Home />} />
        <Route path="contacts" element={<EmergencyContacts />} />
        <Route path="doctor" element={<DoctorMedical />} />
        <Route path="medications" element={<Medications />} />
        <Route path="caregivers" element={<Caregivers />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="wellbeing" element={<Wellbeing />} />
        <Route path="family" element={<FamilyConnect />} />
        <Route path="safety" element={<SafetyCentre />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="plans" element={<Plans />} />
        <Route path="settings" element={<Settings />} />
        <Route path="reports" element={<Reports />} />
        <Route path="requests" element={<CoordinatorOnly><ServiceRequests /></CoordinatorOnly>} />
        <Route path="elders" element={<CoordinatorOnly><ElderProfiles /></CoordinatorOnly>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <DataProvider>
        <ToastProvider>
          {/* HashRouter keeps deep links working on GitHub Pages (no server-side rewrites needed). */}
          <HashRouter>
            <SOSProvider>
              <Shell />
            </SOSProvider>
          </HashRouter>
        </ToastProvider>
      </DataProvider>
    </SettingsProvider>
  );
}
