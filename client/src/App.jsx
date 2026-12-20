import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { State } from './components/ui';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import DecisionList from './pages/DecisionList';
import DecisionDetail from './pages/DecisionDetail';
import DecisionForm from './pages/DecisionForm';
import Timeline from './pages/Timeline';

export default function App() {
  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-gutter-md md:px-page-margin py-section flex flex-col gap-gutter-xl">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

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
