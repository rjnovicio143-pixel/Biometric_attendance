import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  UserPlus, 
  ClipboardList,
  BookOpen, 
  Settings,
  UserCheck, 
  Scan, // GI-DUGANG: Icon para sa Scanning Station
  LogOut 
} from 'lucide-react'; // Import Lucide icons
import { auth } from '../firebase'; // GI-DUGANG: Alang sa logout process
import { signOut } from 'firebase/auth'; // GI-DUGANG: Signout trigger
import '../styles/Sidebar.css';

const Sidebar = () => {
  // GI-DUGANG: Logout Functionality
  const handleLogout = async () => {
    try {
      if (window.confirm("Sigurado ka nga gusto ka mag-logout sa system?")) {
        await signOut(auth);
      }
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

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

        {/* GI-DUGANG: Route link paingon sa inyong Active Web-Validation Scanner Component */}
        <li>
          <NavLink to="/attendance-scanner" className={({ isActive }) => isActive ? 'active' : ''}>
            <Scan size={20} className="lucide-icon" /> 
            <span>Scanning Station</span>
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
          <NavLink to="/subjects" className={({ isActive }) => isActive ? 'active' : ''}>
            <BookOpen size={20} className="lucide-icon" /> 
            <span>Subjects</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/class-enrollment" className={({ isActive }) => isActive ? 'active' : ''}>
            <UserCheck size={20} className="lucide-icon" /> 
            <span>Class Enrollment</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''}>
            <Settings size={20} className="lucide-icon" /> 
            <span>Settings</span>
          </NavLink>
        </li>
      </ul>

      {/* GI-AYO: Gidugangan og onClick handler ang logout button */}
      <div className="sidebar-footer">
        <button onClick={handleLogout} className="logout-sidebar-btn">
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;