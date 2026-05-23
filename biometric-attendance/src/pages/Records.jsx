import { useState, useEffect } from 'react';
import { db } from '../firebase'; 
import { 
  collection, 
  onSnapshot, 
  doc, 
  deleteDoc, 
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { 
  UserCog, Trash2, Edit3, Save, X, Search, 
  Fingerprint, RotateCcw 
} from 'lucide-react';
import '../styles/Records.css';

// ADAFRUIT CONFIGURATION CONSTANTS
const AIO_USERNAME = 'Clar13';
const AIO_KEY = 'aio_gfIW31GfWtkqTU39KIhY4t9SRs1i';

const Records = () => {
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({ name: '', section: '' });

  // 1. Fetch data from Cloud Firestore 'students' collection (Real-time listener)
  useEffect(() => {
    const studentsCollection = collection(db, 'students');
    
    const unsubscribe = onSnapshot(studentsCollection, (snapshot) => {
      const list = snapshot.docs.map((doc) => ({
        id: doc.id, 
        ...doc.data(), 
      }));
      setStudents(list);
    }, (error) => {
      console.error("Firestore loading error: ", error);
    });

    return () => unsubscribe();
  }, []);

  // Helper function to dispatch operations directly to Adafruit IO Feeds
  const sendAdafruitCommand = async (feed, value) => {
    try {
      // GI-AYO: Gidugangan og saktong backticks para sa API URL template literal
      const response = await fetch(
        `https://io.adafruit.com/api/v2/${AIO_USERNAME}/feeds/${feed}/data`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AIO-Key': AIO_KEY
          },
          body: JSON.stringify({ value: String(value) }) 
        }
      );

      if (!response.ok) {
        // GI-AYO: Gidugangan og backticks para sa Error throw literal
        throw new Error(`Adafruit API HTTP error status: ${response.status}`);
      }

      // GI-AYO: Gidugangan og backticks para sa success log string literal
      console.log(`[MQTT Success] Value "${value}" posted successfully to feed: ${feed}`);
    } catch (err) {
      // GI-AYO: Gidugangan og backticks para sa console error description literal
      console.error(`Failed to send command to Adafruit feed [${feed}]:`, err);
    }
  };

  // 2. Delete One: Clears the local hardware sensor template, wipes local EEPROM, and drops firestore document.
  const deleteOne = async (id) => {
    // GI-AYO: Gidugangan og backticks ang window.confirm aron dili mo-error ang string interpolation
    if (window.confirm(`Sigurado ka nga tangtangon ang student ID #${id} lakip ang iyang fingerprint sa sensor?`)) {
      try {
        // Post deletion command to MQTT broker
        await sendAdafruitCommand('delete-command', id);

        // Clear the record from Firestore completely
        const studentDocRef = doc(db, 'students', id);
        await deleteDoc(studentDocRef);
        
        // GI-AYO: Gidugangan og backticks para sa alert message interpolation
        alert(`Delete command sent to sensor and record ID #${id} removed from database!`);
      } catch (err) {
        console.error(err);
        alert("Failed to delete the student document.");
      }
    }
  };

  // 3. Clear Entire Memory: Full-scale system wipe out (Flag 99 dispatched to hardware)
  const clearEntireMemory = async () => {
    if (window.confirm("WARNING: Kining action makatangtang sa TANANG estudyante sa listahan UG sa sensor memory. Padayon?")) {
      try {
        // Fire flag value 99 into the delete-command feed to run sensor format loops
        await sendAdafruitCommand('delete-command', '99');

        // Clean out every record in the Firestore collection via Batch action
        const batch = writeBatch(db);
        students.forEach((student) => {
          const docRef = doc(db, 'students', student.id);
          batch.delete(docRef);
        });
        await batch.commit();
        
        alert("System Reset command sent to hardware and all database records cleared!");
      } catch (err) {
        console.error(err);
        alert("Failed to clear database records.");
      }
    }
  };

  // 4. Update Student Info (Cloud Firestore + Microcontroller Sync)
  const handleUpdate = async (id) => {
    try {
      // Step A: Update the document in Cloud Firestore
      const studentDocRef = doc(db, 'students', id);
      await updateDoc(studentDocRef, {
        name: editData.name,
        section: editData.section,
      });

      // Step B: Build string data payload (Format: "id|name|section")
      // GI-AYO: Gisulod og saktong backticks ang payload constructor string literal
      const rawUpdatePayload = `${id}|${editData.name.trim()}|${editData.section.trim()}`;

      // Step C: Push the data payload directly to the microcontroller via Adafruit IO
      await sendAdafruitCommand('update-command', rawUpdatePayload);

      setEditingId(null);
      alert("Update synchronized successfully across database and hardware!");
    } catch (err) {
      console.error(err);
      alert("Failed to update student data.");
    }
  };

  const filteredStudents = students.filter((s) =>
    s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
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
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', color: '#666', padding: '20px' }}>
                  No student records found.
                </td>
              </tr>
            ) : (
              filteredStudents.map((student) => (
                <tr key={student.id}>
                  <td className="id-cell">{student.id}</td>
                  <td>
                    {editingId === student.id ? (
                      <input 
                        className="edit-input"
                        value={editData.name}
                        onChange={(e) => setEditData({...editData, name: e.target.value})}
                      />
                    ) : (
                      student.name
                    )}
                  </td>
                  <td>
                    {editingId === student.id ? (
                      <input 
                        className="edit-input"
                        value={editData.section}
                        onChange={(e) => setEditData({...editData, section: e.target.value})}
                      />
                    ) : (
                      student.section
                    )}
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
                          setEditData({ name: student.name || '', section: student.section || '' });
                        }}><Edit3 size={18} /></button>
                        <button className="delete-btn" onClick={() => deleteOne(student.id)}><Trash2 size={18} /></button>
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

export default Records;