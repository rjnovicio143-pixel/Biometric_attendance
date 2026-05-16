import { useState, useEffect } from 'react';
import { db } from '../firebase'; // Import 'db' subay sa inyong firebase.js
import { ref, set, onValue } from 'firebase/database';
import '../styles/EnrollStudent.css';

const EnrollStudent = () => {
  const [studentData, setStudentData] = useState({ name: '', section: '' });
  const [isScanning, setIsScanning] = useState(false);
  const [message, setMessage] = useState('');
  const [statusType, setStatusType] = useState('wait'); // Dynamic styling para sa error/success

  useEffect(() => {
    const enrollmentRef = ref(db, 'enrollment_status');

    // Kanunay mag-paminaw sa kausaban sa RTDB
    const unsubscribe = onValue(enrollmentRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) return;

      // Kung human na og scan ang hardware, ibalik kini sa 'IDLE' sa ESP8266
      if (data.command === 'IDLE') {
        setIsScanning((currentlyScanning) => {
          // Kung gikan kini sa aktwal nga scanning status
          if (currentlyScanning) {
            if (data.studentID && data.studentID !== "") {
              // SUCCESS: Naay nakuha nga ID gikan sa hardware ug na-save na sa Firestore sa Arduino side
              setStatusType('success');
              setMessage(`✅ Enrollment Successful! Saved with Fingerprint ID: ${data.studentID}`);
              
              // I-clear ang input fields human sa malampusong enrollment
              setStudentData({ name: '', section: '' });
            } else {
              // FAILED / TIMEOUT: Gibalik sa IDLE sa hardware apan walay sulod ang studentID
              setStatusType('error');
              setMessage('❌ Enrollment Failed: Timeout or fingerprints did not match.');
            }

            // Awtomatiko nga pawalaon ang pop-up status message human ang 7 ka segundo
            setTimeout(() => {
              setMessage('');
            }, 7000);
          }
          return false; // I-set og balik ang isScanning ngadto sa false aron ma-activate ang button
        });
      }
    });

    return () => unsubscribe();
  }, []); // Gi-clear ang dependency array aron kausa ra mo-connect ang database listener ug malikayan ang lag

  const handleEnroll = () => {
    if (!studentData.name || !studentData.section) {
      alert("Please enter the student's Name and Section.");
      return;
    }

    setIsScanning(true);
    setStatusType('wait');
    setMessage('📡 Connected! Please place your finger on the biometric sensor now...');

    const enrollmentRef = ref(db, 'enrollment_status');

    // Mosulat sa REALTIME DATABASE aron i-trigger ang hardware instant command
    set(enrollmentRef, {
      command: 'SCAN',
      tempName: studentData.name,
      tempSection: studentData.section,
      studentID: "",
      timestamp: Date.now()
    }).catch((err) => {
      console.error("RTDB Error:", err);
      setStatusType('error');
      setMessage('❌ Failed to trigger device. Please check database configuration.');
      setIsScanning(false);
    });
  };

  return (
    <div className="enroll-page">
      {/* Gi-update ngadto sa gold-border ug gold-text alang sa inyong interface design motif */}
      <div className="enroll-container gold-border">
        <div className="enroll-header">
          <h2>Student <span className="gold-text">Enrollment</span></h2>
          <p>Register a new student to the biometric system</p>
        </div>

        <div className="enroll-form">
          <div className="input-group">
            <label>Student Full Name</label>
            <input 
              type="text" 
              placeholder="e.g. Juan Dela Cruz" 
              value={studentData.name}
              onChange={(e) => setStudentData({...studentData, name: e.target.value})}
              disabled={isScanning}
            />
          </div>

          <div className="input-group">
            <label>Section</label>
            <input 
              type="text" 
              placeholder="e.g. BSIT-3A" 
              value={studentData.section}
              onChange={(e) => setStudentData({...studentData, section: e.target.value})}
              disabled={isScanning}
            />
          </div>

          <button 
            className={`enroll-btn ${isScanning ? 'scanning' : ''}`}
            onClick={handleEnroll}
            disabled={isScanning}
          >
            {isScanning ? '⏳ WAITING FOR HARDWARE SCAN...' : '🚀 START ENROLLMENT'}
          </button>

          {message && (
            <div className={`status-msg ${statusType}`}>
              {message}
            </div>
          )}
        </div>
      </div>

      <div className="instruction-box gold-border">
        <h3>Biometric System Flow:</h3>
        <ul>
          <li>1. Input details and click <strong>Start Enrollment</strong>.</li>
          <li>2. Realtime Database triggers the hardware instantly.</li>
          <li>3. Student places their finger <strong>twice</strong> on the sensor for verification.</li>
          <li>4. Arduino saves to Firestore, resets command to 'IDLE', and updates the website.</li>
        </ul>
      </div>
    </div>
  );
};

export default EnrollStudent;