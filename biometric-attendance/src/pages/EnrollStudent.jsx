import { useState } from 'react';
import '../styles/EnrollStudent.css';

const AIO_USERNAME = 'Clar13';
const AIO_KEY = 'aio_gfIW31GfWtkqTU39KIhY4t9SRs1i';

const EnrollStudent = () => {

  const [studentData, setStudentData] = useState({
    name: '',
    section: ''
  });

  const [message, setMessage] = useState('');

  const sendFeed = async (feed, value) => {

    await fetch(
      `https://io.adafruit.com/api/v2/${AIO_USERNAME}/feeds/${feed}/data`,
      {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
          'X-AIO-Key': AIO_KEY
        },

        body: JSON.stringify({
          value: value
        })
      }
    );
  };

  const handleEnroll = async () => {

    if (
      !studentData.name ||
      !studentData.section
    ) {

      alert(
        'Please complete all fields.'
      );

      return;
    }

    try {

      setMessage(
        'Sending enrollment command...'
      );

      await sendFeed(
        'enroll-name',
        studentData.name
      );

      await sendFeed(
        'enroll-section',
        studentData.section
      );

      await sendFeed(
        'enroll-command',
        'SCAN'
      );

      setMessage(
        'Enrollment command sent!'
      );

    } catch (err) {

      console.error(err);

      setMessage(
        'Failed to send command.'
      );
    }
  };

  return (
    <div className="enroll-page">

      <div className="enroll-container">

        <div className="enroll-header">
          <h2>Student Enrollment</h2>
          <p>Biometric Registration System</p>
        </div>

        <div className="enroll-form">
          
          <div className="input-group">
            <label>Student Name</label>
            <input
              type="text"
              placeholder="Student Name"
              value={studentData.name}
              onChange={(e) =>
                setStudentData({
                  ...studentData,
                  name: e.target.value
                })
              }
            />
          </div>

          <div className="input-group">
            <label>Section</label>
            <input
              type="text"
              placeholder="Section"
              value={studentData.section}
              onChange={(e) =>
                setStudentData({
                  ...studentData,
                  section: e.target.value
                })
              }
            />
          </div>

          <button className="enroll-btn" onClick={handleEnroll}>
            START ENROLLMENT
          </button>

          {message && (
            <p className="status-msg wait">{message}</p>
          )}

        </div>

      </div>

      <div className="instruction-box">
        <h3>Instructions</h3>
        <ul>
          <li>1. Enter student name and section details.</li>
          <li>2. Click "Start Enrollment" to prompt hardware scanner.</li>
          <li>3. Place finger on the biometric scanner module.</li>
        </ul>
      </div>

    </div>
  );
};

export default EnrollStudent;