import { useState } from 'react';
import '../styles/EnrollStudent.css';

const AIO_USERNAME = 'Clar13';
const AIO_KEY = 'aio_MvFE03dZ3cm0jLy0wEhiaNHpVmTA';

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

        <h2>Student Enrollment</h2>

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

        <button onClick={handleEnroll}>
          START ENROLLMENT
        </button>

        <p>{message}</p>

      </div>

    </div>
  );
};

export default EnrollStudent;