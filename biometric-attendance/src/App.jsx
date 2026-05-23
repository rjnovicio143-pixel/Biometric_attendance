import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { auth } from './firebase'; // Siguroha nga husto ang path sa imong firebase config
import { onAuthStateChanged } from 'firebase/auth';

import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import EnrollStudent from './pages/EnrollStudent';
import Records from './pages/Records';
import ClassEnrollment from './pages/ClassEnrollment';
import Subjects from './pages/Subjects'; // I-import ang imong Subjects page
import AttendanceScanner from './pages/AttendanceScanner';
import Login from './pages/Login'; // I-import ang imong Login page

import './styles/App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. I-check kung naay naka-login nga user
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return <div className="loading-screen">Loading System...</div>;
  }

  return (
    <Router>
      <Routes>
        {/* 2. Login Route (Walay Sidebar/Header) */}
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/dashboard" />} />

        {/* 3. Protected Routes (Naay Sidebar/Header) */}
        <Route
          path="/*"
          element={
            user ? (
              <div className="app-container">
                <Sidebar />
                <main className="main-content">
                  <Header />
                  <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/enroll" element={<EnrollStudent />} />
                    <Route path="/records" element={<Records />} />
                    <Route path="/subjects" element={<Subjects />} />
                    <Route path="/class-enrollment" element={<ClassEnrollment />} />
                    <Route path="/attendance-scanner" element={<AttendanceScanner />} />
                  </Routes>
                </main>
              </div>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
      </Routes>
    </Router>
  );
}

export default App;