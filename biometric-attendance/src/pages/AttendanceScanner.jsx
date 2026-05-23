import { useState, useEffect, useRef } from 'react';
import { db } from '../firebase'; 
import { collection, onSnapshot, query, where, addDoc, updateDoc, doc, getDocs } from 'firebase/firestore';
import { Scan, BookOpen, UserCheck, Clock } from 'lucide-react';
import '../styles/AttendanceScanner.css'; 

// ADAFRUIT CONFIGURATION CONSTANTS
const AIO_USERNAME = 'Clar13';
const AIO_KEY = 'aio_gfIW31GfWtkqTU39KIhY4t9SRs1i';
const SCAN_FEED_KEY = 'enroll-command';      // Maminaw sa nascan nga data gikan sa hardware
const UPDATE_FEED_KEY = 'update-command';    // Padalhan sa active subject code ngadto sa hardware

const AttendanceScanner = () => {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [inputStudentID, setInputStudentID] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [attendanceLogs, setAttendanceLogs] = useState({});
  
  const idInputRef = useRef(null);
  const lastProcessedValueRef = useRef(''); // Gi-gunitan aron dili mag-balikbalik ang pag-process sa parehong scan value

  // 1. Pagkuha sa tanang Masterlist sa Subjects para sa Dropdown (Firestore)
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'subjects'), (snapshot) => {
      const subList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSubjects(subList);
      if (subList.length > 0 && !selectedSubject) {
        setSelectedSubject(subList[0].id);
      }
    });
    return () => unsubscribe();
  }, []);

  // 🚀 TRIGGER ENGINE: I-pasa ang Active Subject ID ngadto sa Hardware matag ilis sa Dropdown monitor control screen
  useEffect(() => {
    if (!selectedSubject) return;

    const sendSubjectToHardware = async () => {
      try {
        console.log(`Locking hardware constraint to subject ID: ${selectedSubject}`);
        const subjectPayload = `SET_SUBJECT|${selectedSubject}`;

        await fetch(
          `https://io.adafruit.com/api/v2/${AIO_USERNAME}/feeds/${UPDATE_FEED_KEY}/data`,
          {
            method: 'POST',
            headers: {
              'X-AIO-Key': AIO_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ value: subjectPayload })
          }
        );
      } catch (err) {
        console.error("Failed to broadcast subject lock to Adafruit broker:", err);
      }
    };

    sendSubjectToHardware();
  }, [selectedSubject]);

  // 2. LIVE MASTERLIST LOAD: Gi-limit sa view para lang sa gi-select karon nga subject sa monitor panel
  useEffect(() => {
    if (!selectedSubject) {
      setEnrolledStudents([]);
      return;
    }

    const enrollmentsRef = collection(db, 'subject_enrollments');
    const q = query(enrollmentsRef, where('subjectId', '==', selectedSubject));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const students = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setEnrolledStudents(students);
    });

    return () => unsubscribe();
  }, [selectedSubject]);

  // 3. LIVE LOGS MONITOR: Real-time update sa active attendance view table base sa selected subject
  useEffect(() => {
    if (!selectedSubject) {
      setAttendanceLogs({});
      return;
    }

    // Siguradohon nga makuha ang husto nga local date format (YYYY-MM-DD) alang sa live tracking filter
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    const logsRef = collection(db, 'attendance_logs');
    const q = query(
      logsRef,
      where('subjectId', '==', selectedSubject),
      where('date', '==', todayStr)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logsMap = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.studentID) {
          logsMap[String(data.studentID).trim()] = { logId: doc.id, ...data };
        }
      });
      setAttendanceLogs(logsMap);
    });

    return () => unsubscribe();
  }, [selectedSubject]);

  // 4. GLOBAL ADAFRUIT POLLING LISTENER
  useEffect(() => {
    const fetchLatestAdafruitScan = async () => {
      try {
        const response = await fetch(
          `https://io.adafruit.com/api/v2/${AIO_USERNAME}/feeds/${SCAN_FEED_KEY}/data/last`,
          {
            headers: { 'X-AIO-Key': AIO_KEY }
          }
        );

        if (!response.ok) return;
        const data = await response.json();
        const latestValue = data.value ? data.value.trim() : '';

        if (latestValue && latestValue !== 'IDLE' && latestValue !== lastProcessedValueRef.current) {
          lastProcessedValueRef.current = latestValue;
          console.log(`Adafruit Hardware Pipeline Packet detected: ${latestValue}`);
          
          // I-padala sa cross-checking multi-subject processing engine
          processAttendanceScan(latestValue);
        }
      } catch (err) {
        console.error("Adafruit polling error:", err);
      }
    };

    const interval = setInterval(fetchLatestAdafruitScan, 2000);
    return () => clearInterval(interval);
  }, [selectedSubject]);

  // 5. MULTI-SUBJECT DYNAMIC CORE PROCESS ENGINE (Cross-checking & Deep Query)
  const processAttendanceScan = async (rawPayload) => {
    setLoading(true);

    try {
      let scannedID = rawPayload;
      let hardwareSubjectCode = ''; 

      // 🛑 STEP 1: PARSING THE HARDWARE STRINGS
      if (rawPayload.includes('|')) {
        const parts = rawPayload.split('|');
        scannedID = parts[0].trim();            // makuha ang "1" or "2"
        hardwareSubjectCode = parts[1].trim();  // makuha ang alternative code/name tag gikan sa hardware
      }

      console.log(`[PROCESSING STREAM] Checking ID Slot: #${scannedID} | Hardware Ref: ${hardwareSubjectCode}`);

      // 🔍 STEP 2: DYNAMIC FIRESTORE SEARCH OVERRIDE
      const enrollmentsRef = collection(db, 'subject_enrollments');
      const qEnrollment = query(
        enrollmentsRef, 
        where('studentID', '==', scannedID)
      );
      
      const enrollmentSnapshot = await getDocs(qEnrollment);
      
      if (enrollmentSnapshot.empty) {
        console.warn(`Access Denied: Hardware Student ID [${scannedID}] is NOT enrolled in any class!`);
        setLoading(false);
        return;
      }

      // Kuhaon ang dynamic enrollment payload setup metadata match
      const enrollmentData = enrollmentSnapshot.docs[0].data();
      const targetSubjectID = enrollmentData.subjectId; 

      // 🟢 STEP 3: PETSA UG TIMESTAMP LOGIC GENERATION
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', { hour12: false });
      
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`; 

      // 🔄 STEP 4: ATTENDANCE LOG REALTIME CROSS-CHECK
      const logsRef = collection(db, 'attendance_logs');
      const qLogCheck = query(
        logsRef,
        where('studentID', '==', scannedID),
        where('subjectId', '==', targetSubjectID),
        where('date', '==', todayStr)
      );
      
      const logCheckSnapshot = await getDocs(qLogCheck);
      
      if (logCheckSnapshot.empty) {
        // CASE A: KASAMTANGANG TIME IN SA MAONG VALIDAD SUBJECT
        await addDoc(collection(db, 'attendance_logs'), {
          studentID: scannedID,                  
          subjectId: targetSubjectID,
          name: enrollmentData.studentName || enrollmentData.name || "Unknown Student", 
          section: enrollmentData.section || "N/A",      
          timeIn: timeStr,
          timeOut: "STILL IN",
          date: todayStr, 
          timestamp: now
        });

        console.log(`TIME IN Recorded: ${scannedID} at ${timeStr}`);

        // Auto-focus panel switch alignment framework shortcut link
        if (targetSubjectID !== selectedSubject) {
          setSelectedSubject(targetSubjectID); 
        }
      } else {
        const logDoc = logCheckSnapshot.docs[0];
        const logData = logDoc.data();

        if (logData.timeOut === "STILL IN") {
          // CASE B: AUTOMATIC TIME OUT ROUTE
          const logDocRef = doc(db, 'attendance_logs', logDoc.id);
          await updateDoc(logDocRef, {
            timeOut: timeStr
          });

          console.log(`TIME OUT Recorded: ${scannedID} at ${timeStr}`);
          
          if (targetSubjectID !== selectedSubject) {
            setSelectedSubject(targetSubjectID);
          }
        } else {
          console.log(`Attendance already completed for ID: ${scannedID}`);
        }
      }

    } catch (error) {
      console.error("Error running multi-subject cross routing engine validation: ", error);
    } finally {
      setLoading(false);
    }
  };

  // Manu-mano nga scan submission gamit ang keyboard/input field (para sa debug)
  const handleManualFormSubmit = (e) => {
    e.preventDefault();
    if (!inputStudentID.trim()) return;
    processAttendanceScan(inputStudentID.trim());
    setInputStudentID('');
  };

  const presentCount = Object.keys(attendanceLogs).length;

  return (
    <div className="scanner-container-page" onClick={() => idInputRef.current?.focus()}> 
      <div className="scanner-header-panel">
        <div className="scanner-title-area">
          <h1>Attendance <span className="scanner-sky-text">Scanning Terminal</span></h1>
          <p>Real-time automated Adafruit IO MQTT hardware synchronization engine</p>
        </div>
      </div>

      <div className="scanner-main-content-wrapper">
        
        {/* UPPER CONTROLLER PANEL */}
        <div className="scanner-card-window">
          <div className="scanner-control-group">
            <label><BookOpen size={14} /> Active Class / Subject Monitor Filter</label>
            <select 
              value={selectedSubject} 
              onChange={(e) => {
                setSelectedSubject(e.target.value);
                lastProcessedValueRef.current = ''; 
              }}
              onClick={(e) => e.stopPropagation()} 
            >
              <option value="">-- Select View Monitor Target Class --</option>
              {subjects.map(sub => (
                <option key={sub.id} value={sub.id}>{sub.code || sub.subjectCode} - {sub.title || sub.subjectTitle}</option>
              ))}
            </select>
          </div>

          {/* Hidden form para sa manual override testing */}
          <form onSubmit={handleManualFormSubmit}>
            <input 
              ref={idInputRef}
              type="text" 
              value={inputStudentID}
              onChange={(e) => setInputStudentID(e.target.value)}
              disabled={!selectedSubject || loading}
              autoFocus 
              className="scanner-hidden-input"
            />
          </form>

          <div className={`scanner-monitor-status-bar ${selectedSubject ? 'active-ready' : 'locked'}`}>
            <Scan size={18} className={selectedSubject ? "scanner-biometric-pulse" : ""} />
            <span>{selectedSubject ? "SYSTEM LIVE MATRIX ACTIVE: Listening multi-subject dynamic stream triggers..." : "TERMINAL LOCKED: Select a class view panel filter"}</span>
          </div>
        </div>

        {/* MASTERLIST MONITOR TABLE BOARD */}
        <div className="scanner-card-window table-card-window">
          <div className="scanner-table-header-flex">
            <h3>
              <UserCheck size={18} className="scanner-sky-text" /> 
              Class Masterlist Real-Time Monitor View
            </h3>
            <div className="scanner-counter-tags-row">
              <span className="tag-enrolled">Enrolled: {enrolledStudents.length}</span>
              <span className="tag-present">Present: {presentCount}</span>
              <span className="tag-absent">Absent: {enrolledStudents.length - presentCount}</span>
            </div>
          </div>

          <div className="scanner-table-responsive-scroll">
            <table className="scanner-terminal-grid-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Section</th>
                  <th style={{ textAlign: 'center' }}><Clock size={14} /> Time In</th>
                  <th style={{ textAlign: 'center' }}><Clock size={14} /> Time Out</th>
                </tr>
              </thead>
              <tbody>
                {enrolledStudents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="scanner-empty-table-row">
                      No students are currently enrolled in this subject.
                    </td>
                  </tr>
                ) : (
                  enrolledStudents.map((student) => {
                    const studentKey = String(student.studentID || student.studentId || '').trim();
                    const currentLog = attendanceLogs[studentKey];
                    
                    return (
                      <tr key={student.id}>
                        <td className="student-id-cell">{studentKey}</td>
                        <td className="student-name-cell">{student.studentName || student.name}</td>
                        <td className="student-section-cell">{student.section}</td>
                        
                        <td style={{ textAlign: 'center' }}>
                          {currentLog ? (
                            <span className="time-in-stamp-text">{currentLog.timeIn}</span>
                          ) : (
                            <span className="absent-badge-tag">ABSENT</span>
                          )}
                        </td>
                        
                        <td style={{ textAlign: 'center' }}>
                          {currentLog ? (
                            currentLog.timeOut === "STILL IN" ? (
                              <span className="inside-badge-tag">INSIDE</span>
                            ) : (
                              <span className="time-out-stamp-text">{currentLog.timeOut}</span>
                            )
                          ) : (
                            <span className="disabled-dash-text">--</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AttendanceScanner;