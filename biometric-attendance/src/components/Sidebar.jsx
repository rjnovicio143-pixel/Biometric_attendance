import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  UserPlus, 
  ClipboardList, 
  Settings, 
  LogOut 
} from 'lucide-react'; // Import Lucide icons
import '../styles/Sidebar.css';

const Sidebar = () => {
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <h3 className="sky-text">BIOMETRIC</h3>
        <p>Attendance System</p>
      </div>
      
      <ul className="sidebar-menu">
        <li>
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
            <LayoutDashboard size={20} className="lucide-icon" /> 
            <span>Dashboard</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/enroll" className={({ isActive }) => isActive ? 'active' : ''}>
            <UserPlus size={20} className="lucide-icon" /> 
            <span>Enroll Student</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/records" className={({ isActive }) => isActive ? 'active' : ''}>
            <ClipboardList size={20} className="lucide-icon" /> 
            <span>Records</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''}>
            <Settings size={20} className="lucide-icon" /> 
            <span>Settings</span>
          </NavLink>
        </li>
      </ul>

      <div className="sidebar-footer">
        <button className="logout-sidebar-btn">
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;