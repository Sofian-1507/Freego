import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import DecisionList from './pages/DecisionList';
import DecisionDetail from './pages/DecisionDetail';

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
            <Route path="/decisions/:id" element={<DecisionDetail />} />
          </Route>

          <Route path="*" element={<p className="state">Page not found. <Link to="/">Go home</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
