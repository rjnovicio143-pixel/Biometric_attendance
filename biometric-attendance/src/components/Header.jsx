// src/components/Header.jsx
import { useState, useEffect } from 'react';
import '../styles/Header.css';

const Header = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="main-header">
      <div className="header-left">
        {/* Pwede nimo butangan og Search bar diri puhon */}
      </div>

      <div className="header-right">
        <div className="time-display">
          {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
        
        <div className="badge-admin">
          <span>👑</span> Instructor
        </div>

        <div className="user-profile">
          <div className="user-info">
            <span className="user-name">Instructor </span>
            <span className="user-role">Teacher / Instructor</span>
          </div>
          <div className="user-avatar">👤</div>
        </div>

        <button className="logout-btn">
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Header;