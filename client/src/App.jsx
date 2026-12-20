import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { State } from './components/ui';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import DecisionList from './pages/DecisionList';
import DecisionDetail from './pages/DecisionDetail';
import DecisionForm from './pages/DecisionForm';
import Timeline from './pages/Timeline';

// Everything inside the app: the navigation bar, the page and the footer
function AppFrame() {
  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-gutter-md md:px-page-margin py-section flex flex-col gap-gutter-xl">
        <Routes>
          {/* Everything nested here needs a logged-in user */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DecisionList />} />
            {/* key makes React start a fresh form when moving between new and edit */}
            <Route path="/decisions/new" element={<DecisionForm key="new" />} />
            <Route path="/decisions/:id" element={<DecisionDetail />} />
            <Route path="/decisions/:id/edit" element={<DecisionForm key="edit" />} />
            <Route path="/timeline" element={<Timeline />} />
          </Route>

          <Route path="*" element={<State>Page not found. <Link className="text-accent" to="/">Go home</Link></State>} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* The sign-in pages fill the whole window, without the navigation bar */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/*" element={<AppFrame />} />
    </Routes>
  );
}
