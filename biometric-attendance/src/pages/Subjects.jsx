import { useState, useEffect } from 'react';
import { db } from '../firebase'; 
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  doc, 
  deleteDoc, 
  updateDoc 
} from 'firebase/firestore';
import { 
  BookOpen, Plus, Trash2, Edit3, Save, X, Search, Landmark 
} from 'lucide-react';
import '../styles/Subjects.css'; 

const Subjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // State para sa bag-ong isulod nga subject
  const [newSubject, setNewSubject] = useState({
    code: '',
    title: '',
    department: ''
  });

  // State para sa pag-edit
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({ code: '', title: '', department: '' });

  // Listahan sa mga Department para sa Dropdown Selection
  const departmentsList = [
    "College of Information Technology",
    "College of Education",
    "College of Criminal Justice Taxation",
    "College of Arts and Sciences",
    "Business Administration"
  ];

  // 1. Paminaw sa 'subjects' collection gikan sa Firestore (Real-time)
  useEffect(() => {
    const subjectsCollection = collection(db, 'subjects');
    
    const unsubscribe = onSnapshot(subjectsCollection, (snapshot) => {
      const list = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setSubjects(list);
    }, (error) => {
      console.error("Error loading subjects: ", error);
    });

    return () => unsubscribe();
  }, []);

  // 2. Add Subject ngadto sa Firestore Database
  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!newSubject.code.trim() || !newSubject.title.trim() || !newSubject.department) {
      alert("Palihug og sulod sa tanang gikinahanglan nga fields!");
      return;
    }

    try {
      const subjectsCollection = collection(db, 'subjects');
      await addDoc(subjectsCollection, {
        code: newSubject.code.trim().toUpperCase(),
        title: newSubject.title.trim(),
        department: newSubject.department,
        createdAt: new Date()
      });

      // I-clear ang input fields human makasave
      setNewSubject({ code: '', title: '', department: '' });
      alert("Subject added successfully!");
    } catch (err) {
      console.error("Error adding subject: ", err);
      alert("Failed to add subject.");
    }
  };

  // 3. Delete Subject Row
  const handleDelete = async (id, code) => {
    if (window.confirm(`Sigurado ka nga tangtangon ang subject nga ${code}?`)) {
      try {
        await deleteDoc(doc(db, 'subjects', id));
        alert("Subject deleted successfully!");
      } catch (err) {
        console.error("Error deleting subject: ", err);
        alert("Failed to delete subject.");
      }
    }
  };

  // 4. Update Subject Details
  const handleUpdate = async (id) => {
    if (!editData.code.trim() || !editData.title.trim() || !editData.department) {
      alert("Dili pwede nga blangko ang mga fields sa pag-edit!");
      return;
    }

    try {
      const subjectDocRef = doc(db, 'subjects', id);
      await updateDoc(subjectDocRef, {
        code: editData.code.trim().toUpperCase(),
        title: editData.title.trim(),
        department: editData.department,
      });
      setEditingId(null);
      alert("Subject updated successfully!");
    } catch (err) {
      console.error("Error updating subject: ", err);
      alert("Failed to update subject data.");
    }
  };

  // Filter para sa search functionality (Code, Title, o Department)
  const filteredSubjects = subjects.filter((sub) =>
    (sub.code || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (sub.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (sub.department || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="subjects-page">
      {/* HEADER SECTION */}
      <div className="subjects-header">
        <div className="title-section">
          <BookOpen className="sky-text" size={32} />
          <h2>Manage <span className="sky-text">Subjects</span></h2>
        </div>

        <div className="search-bar">
          <Search size={18} />
          <input 
            type="text" 
            placeholder="Search code, title, or department..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* INPUT FORM SECTION */}
      <div className="form-container sky-border">
        <h3>Add New Subject</h3>
        <form onSubmit={handleAddSubject} className="subject-form">
          <div className="input-group">
            <label>Subject Code</label>
            <input 
              type="text" 
              placeholder="e.g., IT 101" 
              value={newSubject.code}
              onChange={(e) => setNewSubject({...newSubject, code: e.target.value})}
            />
          </div>

          <div className="input-group">
            <label>Subject Title</label>
            <input 
              type="text" 
              placeholder="e.g., Database Management System" 
              value={newSubject.title}
              onChange={(e) => setNewSubject({...newSubject, title: e.target.value})}
            />
          </div>

          <div className="input-group">
            <label>Department</label>
            <select 
              value={newSubject.department}
              onChange={(e) => setNewSubject({...newSubject, department: e.target.value})}
            >
              <option value="">-- Select Department --</option>
              {departmentsList.map((dept, idx) => (
                <option key={idx} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          <button type="submit" className="add-btn">
            <Plus size={18} /> Add Subject
          </button>
        </form>
      </div>

      {/* DATA TABLE SECTION */}
      <div className="table-container sky-border">
        <table className="subjects-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Subject Title</th>
              <th>Department</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredSubjects.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', color: '#666', padding: '20px' }}>
                  No subject records found.
                </td>
              </tr>
            ) : (
              filteredSubjects.map((sub) => (
                <tr key={sub.id}>
                  {/* Subject Code Cell */}
                  <td className="code-cell">
                    {editingId === sub.id ? (
                      <input 
                        className="edit-input uppercase"
                        value={editData.code}
                        onChange={(e) => setEditData({...editData, code: e.target.value})}
                      />
                    ) : (
                      sub.code
                    )}
                  </td>

                  {/* Title Cell */}
                  <td>
                    {editingId === sub.id ? (
                      <input 
                        className="edit-input"
                        value={editData.title}
                        onChange={(e) => setEditData({...editData, title: e.target.value})}
                      />
                    ) : (
                      sub.title
                    )}
                  </td>

                  {/* Department Cell */}
                  <td>
                    {editingId === sub.id ? (
                      <select 
                        className="edit-input"
                        value={editData.department}
                        onChange={(e) => setEditData({...editData, department: e.target.value})}
                      >
                        {departmentsList.map((dept, idx) => (
                          <option key={idx} value={dept}>{dept}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="dept-badge"><Landmark size={12} /> {sub.department}</span>
                    )}
                  </td>

                  {/* Actions Cell */}
                  <td className="actions-cell">
                    {editingId === sub.id ? (
                      <>
                        <button className="save-btn" onClick={() => handleUpdate(sub.id)}><Save size={18} /></button>
                        <button className="cancel-btn" onClick={() => setEditingId(null)}><X size={18} /></button>
                      </>
                    ) : (
                      <>
                        <button className="edit-btn" onClick={() => {
                          setEditingId(sub.id);
                          setEditData({ 
                            code: sub.code || '', 
                            title: sub.title || '', 
                            department: sub.department || departmentsList[0] 
                          });
                        }}><Edit3 size={18} /></button>
                        <button className="delete-btn" onClick={() => handleDelete(sub.id, sub.code)}><Trash2 size={18} /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Subjects;