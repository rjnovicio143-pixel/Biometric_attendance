import { useEffect, useState } from 'react';
import { firestore } from '../firebase'; // Ensure this points to your firebase file exporting 'firestore'
import { collection, onSnapshot } from 'firebase/firestore';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const [logs, setLogs] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [stats, setStats] = useState({ total: 0, activeNow: 0 });

  useEffect(() => {
    // 1. Listen to Cloud Firestore collection 'attendance_logs' in real-time
    const attendanceCollection = collection(firestore, 'attendance_logs');

    const unsubscribe = onSnapshot(attendanceCollection, (snapshot) => {
      if (!snapshot.empty) {
        const formattedLogs = snapshot.docs.map(doc => {
          const entry = doc.data();
          
          // Use values directly from your Firestore fields
          const rawTimeIn = entry.timeIn || ""; 
          const rawTimeOut = entry.timeOut || "";

          return {
            id: doc.id,
            name: entry.name || "Unknown",
            section: entry.section || "N/A",
            timeIn: rawTimeIn ? rawTimeIn : "---",
            timeOut: rawTimeOut ? rawTimeOut : "STILL IN",
            status: rawTimeOut ? "OUT" : "IN",
            rawTime: rawTimeIn
          };
        }).reverse(); // Display latest scans first

        setLogs(formattedLogs);

        // 2. Compute Real-time Statistics
        const currentlyIn = formattedLogs.filter(log => log.status === "IN").length;
        setStats({ total: formattedLogs.length, activeNow: currentlyIn });

        // 3. Graph Analytics: Group scans by hour based on 'timeIn' string (HH:MM:SS)
        const hourCounts = formattedLogs.reduce((acc, log) => {
          if (log.rawTime && log.rawTime.includes(':')) {
            // Extracts the hour part from "15:23:28" -> "15:00"
            const hour = log.rawTime.split(':')[0] + ":00";
            acc[hour] = (acc[hour] || 0) + 1;
          }
          return acc;
        }, {});

        const graphArray = Object.keys(hourCounts)
          .sort((a, b) => parseInt(a) - parseInt(b))
          .map(h => ({ hour: h, count: hourCounts[h] }));
        
        setChartData(graphArray);
      }
    }, (error) => {
      console.error("Firestore Subscription Error:", error);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <h1>Biometric <span className="sky-text">Attendance</span></h1>
        
        <div className="status-cards">
          <div className="card sky-border">
            <div className="card-icon sky-bg">👥</div>
            <div className="card-info">
              <h3>{stats.total}</h3>
              <p>Total Logs Today</p>
            </div>
          </div>
          <div className="card sky-border" style={{ borderColor: '#28a745' }}>
            <div className="card-icon" style={{ background: '#28a745' }}>📍</div>
            <div className="card-info">
              <h3>{stats.activeNow}</h3>
              <p>Currently In-Campus</p>
            </div>
          </div>
        </div>
      </header>

      <div className="graph-container sky-border">
        <h3>Peak Attendance Hours</h3>
        <div style={{ width: '100%', height: 250 }}>
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#222" />
              <XAxis dataKey="hour" stroke="#888" fontSize={12} />
              <YAxis stroke="#888" fontSize={12} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#111', border: '1px solid #00BFFF', borderRadius: '10px' }}
                itemStyle={{ color: '#00BFFF' }}
              />
              <Line 
                type="monotone" 
                dataKey="count" 
                stroke="#00BFFF" 
                strokeWidth={4} 
                dot={{ r: 6, fill: '#00BFFF', strokeWidth: 2, stroke: '#0c0c0c' }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="table-container sky-border">
        <div className="table-header">
          <h3>Real-time Scan Activity</h3>
          <span className="live-indicator">● LIVE</span>
        </div>
        <table className="attendance-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Section</th>
              <th>Time In</th>
              <th>Time Out</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td><strong>{log.name}</strong></td>
                <td>{log.section}</td>
                <td>{log.timeIn}</td>
                <td><span style={{ color: log.timeOut === "STILL IN" ? '#666' : '#ccc' }}>{log.timeOut}</span></td>
                <td>
                  <span className={`badge ${log.status === 'IN' ? 'present' : 'absent'}`}>
                    {log.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Dashboard;