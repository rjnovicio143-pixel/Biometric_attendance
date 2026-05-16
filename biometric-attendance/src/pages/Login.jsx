import { useState } from 'react';
import { auth } from '../firebase'; // Using your firebase config file
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { Lock, User, ShieldCheck, GraduationCap, Loader2 } from 'lucide-react';
import '../styles/Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin'); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 1. Firebase Auth Login Only
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. Client-side Role Validation based on Email Pattern
      // Example: admin@tcc.edu.ph vs instructor@tcc.edu.ph
      let userRole = 'instructor';
      if (user.email.includes('admin')) {
        userRole = 'admin';
      }

      // 3. Validate if the selected role matches the account role
      if (userRole === role) {
        navigate(role === 'admin' ? '/dashboard' : '/instructor-home');
      } else {
        setError(`You are not registered as an ${role.toUpperCase()}.`);
        await signOut(auth);
      }

    } catch (err) {
      setError('Incorrect Email or Password. Please try again.');
      console.error("Login Error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-box sky-border">
        <div className="login-header">
          <div className="logo-icon">
            <ShieldCheck size={40} className="sky-text" />
          </div>
          <h2>Biometric <span className="sky-text">System</span></h2>
          <p>Palihog pagsulod sa imong account</p>
        </div>

        {/* Role Selector */}
        <div className="role-selector">
          <button 
            type="button"
            className={role === 'admin' ? 'active' : ''} 
            onClick={() => setRole('admin')}
          >
            <Lock size={16} /> Admin
          </button>
          <button 
            type="button"
            className={role === 'instructor' ? 'active' : ''} 
            onClick={() => setRole('instructor')}
          >
            <GraduationCap size={16} /> Instructor
          </button>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="input-group">
            <label>Email Address</label>
            <div className="input-with-icon">
              <User size={18} />
              <input 
                type="email" 
                placeholder="admin@tcc.edu.ph"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>
          </div>

          <div className="input-group">
            <label>Password</label>
            <div className="input-with-icon">
              <Lock size={18} />
              <input 
                type="password" 
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
            </div>
          </div>

          {error && <p className="error-msg">{error}</p>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? <Loader2 className="spin" /> : 'LOGIN KARON'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;