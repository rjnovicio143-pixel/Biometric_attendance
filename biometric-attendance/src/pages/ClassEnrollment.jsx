import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  query, 
  where, 
  getDocs,
  deleteDoc,
  doc
} from 'firebase/firestore';
import { UserCheck, Plus, Trash2, BookOpen, User, GraduationCap } from 'lucide-react';
import '../styles/ClassEnrollment.css';

const ClassEnrollment = () => {
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [filterSubject, setFilterSubject] = useState('all');

  // 1. Fetch Students, Subjects, ug Enrollments sa Firestore (Real-time)
  useEffect(() => {
    const studentsUnsubscribe = onSnapshot(collection(db, 'students'), (snapshot) => {
      setStudents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const subjectsUnsubscribe = onSnapshot(collection(db, 'subjects'), (snapshot) => {
      setSubjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const enrollmentsUnsubscribe = onSnapshot(collection(db, 'subject_enrollments'), (snapshot) => {
      setEnrollments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      studentsUnsubscribe();
      subjectsUnsubscribe();
      enrollmentsUnsubscribe();
    };
  }, []);

  // 2. Pag-enroll sa Student ngadto sa Subject
  const handleEnroll = async (e) => {
    e.preventDefault();
    if (!selectedStudent || !selectedSubject) {
      alert("Palihug og pili og Estudyante ug Subject!");
      return;
    }

    // Pangitaon ang detalye sa napilian nga student ug subject gikan sa loaded states
    const studentData = students.find(s => s.id === selectedStudent);
    const subjectData = subjects.find(sub => sub.id === selectedSubject);

    // KINAHANGLAN: Segurohon nga makuha ang hardware fingerID text string (e.g., "1" o "2")
    // Ginapasalig niini nga kung unsa ang gi-set sa inyong student creation sheet, mao itandi sa scanner
    const actualStudentID = studentData.studentID || studentData.studentId || studentData.id;

    try {
      // I-check kung naka-enroll na ba daan ang student sa maong subject gamit ang string comparison
      const q = query(
        collection(db, 'subject_enrollments'), 
        where('studentID', '==', String(actualStudentID).trim()), 
        where('subjectId', '==', selectedSubject)
      );
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        alert("Kini nga estudyante naka-enroll na niini nga subject!");
        return;
      }

      // I-save sa 'subject_enrollments' collection nga naay saktong custom biometric indicators
      await addDoc(collection(db, 'subject_enrollments'), {
        firestoreDocId: studentData.id,            // Alphanumeric document pointer para sa sub-records tracking
        studentID: String(actualStudentID).trim(), // Biometric Bi-directional link (Kini ang basahon sa AttendanceScanner)
        studentName: studentData.name || studentData.studentName || 'Unknown Name',
        section: studentData.section || 'N/A',
        subjectId: subjectData.id,
        subjectCode: subjectData.code,
        subjectTitle: subjectData.title,
        enrolledAt: new Date()
      });

      setSelectedStudent('');
      setSelectedSubject('');
      alert("Estudyante malampusong na-enroll sa subject!");
    } catch (err) {
      console.error("Error enrolling student:", err);
      alert("Failed to enroll student.");
    }
  };

  // 3. Tangtangon ang student gikan sa subject class list
  const handleUnenroll = async (id, name, code) => {
    if (window.confirm(`Sigurado ka nga tangtangon si ${name} gikan sa subject nga ${code}?`)) {
      try {
        await deleteDoc(doc(db, 'subject_enrollments', id));
        alert("Student removed from class list.");
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Filter sa listahan base sa napili nga Subject (Summary View)
  const filteredEnrollments = filterSubject === 'all' 
    ? enrollments 
    : enrollments.filter(e => e.subjectId === filterSubject);

  return (
    <div className="enrollment-page">
      <div className="enrollment-header">
        <div className="title-section">
          <UserCheck className="sky-text" size={32} />
          <h2>Class <span className="sky-text">Enrollment</span></h2>
        </div>
      </div>

      <div className="enrollment-grid">
        {/* FORM SA PAG-ASSIGN */}
        <div className="enroll-form-container sky-border">
          <h3>Assign Student to Subject</h3>
          <form onSubmit={handleEnroll}>
            <div className="input-group">
              <label><User size={16} /> Select Student</label>
              <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}>
                <option value="">-- Pili og Estudyante --</option>
                {students.map(s => (
                  <option key={s.id} value={s.id}>
                    [{s.studentID || s.studentId || 'No ID'}] {s.name} - {s.section}
                  </option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label><BookOpen size={16} /> Select Subject</label>
              <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
                <option value="">-- Pili og Subject --</option>
                {subjects.map(sub => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} : {sub.title}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="enroll-btn">
              <Plus size={18} /> Enroll to Class
            </button>
          </form>
        </div>

        {/* SUMMARY / CLASS LIST FILTER VIEW */}
        <div className="summary-container sky-border">
          <div className="summary-filter-header">
            <h3><GraduationCap size={20} className="sky-text" /> Class Lists Summary</h3>
            <select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)} className="filter-select">
              <option value="all">All Subjects (Show All)</option>
              {subjects.map(sub => (
                <option key={sub.id} value={sub.id}>{sub.code} - Class List</option>
              ))}
            </select>
          </div>

          <div className="enrollment-table-wrapper">
            <table className="enrollment-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Section</th>
                  <th>Subject Code</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredEnrollments.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', color: '#666', padding: '20px' }}>
                      Walay estudyante nga nakalista niini nga filter.
                    </td>
                  </tr>
                ) : (
                  filteredEnrollments.map((en) => (
                    <tr key={en.id}>
                      {/* Gi-siguro nato nga studentID string ang ipakita para match sa inyong logs screenshot */}
                      <td>{en.studentID || en.studentId}</td>
                      <td className="fw-bold">{en.studentName}</td>
                      <td>{en.section}</td>
                      <td><span className="code-badge">{en.subjectCode}</span></td>
                      <td>
                        <button className="unenroll-btn" onClick={() => handleUnenroll(en.id, en.studentName, en.subjectCode)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClassEnrollment;