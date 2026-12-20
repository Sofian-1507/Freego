import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import DecisionList from './pages/DecisionList';
import DecisionDetail from './pages/DecisionDetail';
import DecisionForm from './pages/DecisionForm';
import Timeline from './pages/Timeline';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container page">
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

          <Route path="*" element={<p className="state">Page not found. <Link to="/">Go home</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
