import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { ref, onValue, remove, update } from 'firebase/database';
import { 
  UserCog, Trash2, Edit3, Save, X, Search, 
  Fingerprint, ShieldAlert, RotateCcw 
} from 'lucide-react';
import '../styles/Records.css';

const Records = () => {
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({ Name: '', Section: '' });

  // 1. Fetch data gikan sa daily_attendance (base sa imong image structure)
  useEffect(() => {
    const attendanceRef = ref(db, 'daily_attendance');
    const unsubscribe = onValue(attendanceRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const list = Object.keys(data).map((key) => ({
          id: key, // kani ang "ID_1", "ID_3", etc.
          ...data[key],
        }));
        setStudents(list);
      } else {
        setStudents([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Delete One: Tangtangon ang Fingerprint sa Hardware ug Metadata sa DB
  const deleteOne = (id) => {
    const numericID = parseInt(id.replace('ID_', '')); // "ID_3" -> 3

    if (window.confirm(`Sigurado ka nga tangtangon si ${id} lakip ang iyang fingerprint?`)) {
      const statusRef = ref(db, 'enrollment_status');
      
      // I-send ang DELETE command sa hardware
      update(statusRef, {
        command: "DELETE",
        targetID: numericID
      }).then(() => {
        // Tangtangon ang records sa Firebase
        remove(ref(db, `daily_attendance/${id}`));
        remove(ref(db, `current_status/${id}`));
        alert(`Request Sent: Deleting Fingerprint #${numericID}`);
      });
    }
  };

  // 3. Clear Entire Memory: Wiping everything
  const clearEntireMemory = () => {
    if (window.confirm("WARNING: Kining action makatangtang sa TANANG fingerprints sa sensor ug data sa database. Padayon?")) {
      const statusRef = ref(db, 'enrollment_status');
      
      update(statusRef, { command: "CLEAR_ALL" }).then(() => {
        remove(ref(db, 'daily_attendance'));
        remove(ref(db, 'current_status'));
        alert("System Reset Command Sent!");
      });
    }
  };

  // 4. Update Student Info
  const handleUpdate = (id) => {
    update(ref(db, `daily_attendance/${id}`), {
      Name: editData.Name,
      Section: editData.Section,
    }).then(() => {
      setEditingId(null);
      alert("Update successful!");
    });
  };

  const filteredStudents = students.filter((s) =>
    s.Name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="records-page">
      <div className="records-header">
        <div className="title-section">
          <UserCog className="sky-text" size={32} />
          <h2>Manage <span className="sky-text">Students</span></h2>
        </div>

        <div className="header-actions">
          <div className="search-bar">
            <Search size={18} />
            <input 
              type="text" 
              placeholder="Search student or ID..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="clear-all-btn" onClick={clearEntireMemory}>
            <RotateCcw size={18} /> Reset Sensor
          </button>
        </div>
      </div>

      <div className="table-container sky-border">
        <table className="records-table">
          <thead>
            <tr>
              <th><Fingerprint size={16} /> ID</th>
              <th>Full Name</th>
              <th>Section</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((student) => (
              <tr key={student.id}>
                <td className="id-cell">{student.id}</td>
                <td>
                  {editingId === student.id ? (
                    <input 
                      className="edit-input"
                      value={editData.Name}
                      onChange={(e) => setEditData({...editData, Name: e.target.value})}
                    />
                  ) : (
                    student.Name
                  )}
                </td>
                <td>
                  {editingId === student.id ? (
                    <input 
                      className="edit-input"
                      value={editData.Section}
                      onChange={(e) => setEditData({...editData, Section: e.target.value})}
                    />
                  ) : (
                    student.Section
                  )}
                </td>
                <td>
                  <span className={`status-pill ${student.TimeOut ? 'out' : 'in'}`}>
                    {student.TimeOut ? 'OFF-CAMPUS' : 'PRESENT'}
                  </span>
                </td>
                <td className="actions-cell">
                  {editingId === student.id ? (
                    <>
                      <button className="save-btn" onClick={() => handleUpdate(student.id)}><Save size={18} /></button>
                      <button className="cancel-btn" onClick={() => setEditingId(null)}><X size={18} /></button>
                    </>
                  ) : (
                    <>
                      <button className="edit-btn" onClick={() => {
                        setEditingId(student.id);
                        setEditData({ Name: student.Name, Section: student.Section });
                      }}><Edit3 size={18} /></button>
                      <button className="delete-btn" onClick={() => deleteOne(student.id)}><Trash2 size={18} /></button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Records;