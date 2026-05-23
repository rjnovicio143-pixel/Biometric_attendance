import { useEffect, useState } from 'react';
import { db } from '../firebase'; // Safely referencing the unified 'db' pointer structure
import { collection, onSnapshot, query, where, getDocs } from 'firebase/firestore';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { BookOpen, Calendar, Users, CheckCircle, XCircle } from 'lucide-react';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]); // Default: Karon nga adlaw
  
  const [logs, setLogs] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [pieData, setPieData] = useState([]);
  const [stats, setStats] = useState({ totalEnrolled: 0, present: 0, absent: 0 });

  // Colors para sa Circle Graph (Green para sa Present, Red para sa Absent)
  const COLORS = ['#2ea44f', '#f85149'];

  // 1. Pagkuha sa tanang Subjects para sa dropdown filter
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'subjects'), (snapshot) => {
      const subList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSubjects(subList);
      if (subList.length > 0 && !selectedSubject) {
        setSelectedSubject(subList[0].id); // Auto-select sa unang subject
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Real-time handling sa Attendance Computation (Present vs Absent)
  useEffect(() => {
    if (!selectedSubject || !selectedDate) return;

    const attendanceCollection = collection(db, 'attendance_logs');
    
    const unsubscribe = onSnapshot(attendanceCollection, async (snapshot) => {
      try {
        // Kuhaon ang Class List (mga enrolled students) sa maong subject
        const enrollQuery = query(collection(db, 'subject_enrollments'), where('subjectId', '==', selectedSubject));
        const enrollSnapshot = await getDocs(enrollQuery);
        const enrolledStudents = enrollSnapshot.docs.map(doc => doc.data());
        const totalEnrolled = enrolledStudents.length;

        // Kuhaon ang tanang attendance records
        const allLogs = snapshot.docs.map(doc => {
          const data = doc.data();
          const logDate = data.timestamp?.toDate ? data.timestamp.toDate().toISOString().split('T')[0] : data.date;
          return { id: doc.id, logDate, ...data };
        });
        
        // I-filter ang logs base sa napili nga Subject ug Adlaw
        const filteredLogs = allLogs.filter(log => log.subjectId === selectedSubject && log.logDate === selectedDate);
        
        const presentCount = filteredLogs.length;
        const absentCount = totalEnrolled - presentCount < 0 ? 0 : totalEnrolled - presentCount;

        // I-update ang summary cards
        setStats({
          totalEnrolled: totalEnrolled,
          present: presentCount,
          absent: absentCount
        });

        // Setup para sa Circle Graph (Donut Chart) Summary
        setPieData([
          { name: 'Present', value: presentCount },
          { name: 'Absent', value: absentCount }
        ]);

        // 3. Area Graph Analytics Logic (Hourly Accumulation Trend)
        const hourlyDataMap = filteredLogs.reduce((acc, log) => {
          let rawTime = log.timeIn || "";
          if (!rawTime && log.timestamp?.toDate) {
            rawTime = log.timestamp.toDate().toLocaleTimeString('en-US', { hour12: false });
          }

          if (rawTime && rawTime.includes(':')) {
            const hour = rawTime.split(':')[0] + ":00";
            acc[hour] = (acc[hour] || 0) + 1;
          }
          return acc;
        }, {});

        const targetHours = ["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
        
        let cumulativePresent = 0;
        const areaGraphArray = targetHours.map(hour => {
          const currentHourScans = hourlyDataMap[hour] || 0;
          cumulativePresent += currentHourScans;
          
          const remainingAbsent = totalEnrolled - cumulativePresent < 0 ? 0 : totalEnrolled - cumulativePresent;

          return {
            hour: hour,
            Present: cumulativePresent,
            Absent: remainingAbsent
          };
        });
        
        setChartData(areaGraphArray);

        // I-format ang logs para sa datatable view
        const formattedTableLogs = filteredLogs.map(log => ({
          id: log.id,
          name: log.studentName || log.name || "Unknown Student",
          section: log.section || "N/A",
          subjectCode: log.subjectCode || "N/A",
          timeIn: log.timeIn || (log.timestamp?.toDate ? log.timestamp.toDate().toLocaleTimeString() : "---"),
          timeOut: log.timeOut || "STILL IN",
          status: log.timeOut && log.timeOut !== "STILL IN" ? "OUT" : "IN"
        })).reverse();

        setLogs(formattedTableLogs);

      } catch (err) {
        console.error("Error computing dashboard analytics: ", err);
      }
    });

    return () => unsubscribe();
  }, [selectedSubject, selectedDate]);

  return (
    <div className="dashboard-page">
      {/* FILTER CONTROL PANEL BAR */}
      <header className="dashboard-header-panel sky-border">
        <div className="header-title">
          <h1>Class <span className="sky-text">Analytics</span></h1>
          <p>Real-time present vs absent monitoring</p>
        </div>

        <div className="filter-controls">
          <div className="control-group">
            <label><BookOpen size={14} /> Subject Filter</label>
            <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
              <option value="">-- Select Class --</option>
              {subjects.map(sub => (
                <option key={sub.id} value={sub.id}>{sub.code} - {sub.title}</option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label><Calendar size={14} /> Day Selection</label>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
          </div>
        </div>
      </header>

      {/* THREE STATS CARDS GRID */}
      <div className="status-cards">
        <div className="card sky-border">
          <div className="card-icon sky-bg"><Users size={24} /></div>
          <div className="card-info">
            <h3>{stats.totalEnrolled}</h3>
            <p>Total Enrolled</p>
          </div>
        </div>
        <div className="card sky-border" style={{ borderColor: '#2ea44f' }}>
          <div className="card-icon" style={{ background: '#2ea44f' }}><CheckCircle size={24} /></div>
          <div className="card-info">
            <h3>{stats.present}</h3>
            <p>Total Present</p>
          </div>
        </div>
        <div className="card sky-border" style={{ borderColor: '#f85149' }}>
          <div className="card-icon" style={{ background: '#f85149' }}><XCircle size={24} /></div>
          <div className="card-info">
            <h3>{stats.absent}</h3>
            <p>Total Absent</p>
          </div>
        </div>
      </div>

      {/* TWO COLUMNS GRAPH SECTION (AREA CHART & DONUT CHART SIDE-BY-SIDE) */}
      <div className="charts-grid-layout">
        
        {/* Modern Curved Glow Area Chart */}
        <div className="graph-container sky-border main-chart">
          <h3>Hourly Attendance Comparison Trend</h3>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={chartData} margin={{ top: 15, right: 20, left: -10, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2ea44f" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#2ea44f" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="colorAbsent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f85149" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#f85149" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="hour" stroke="#888" fontSize={12} tickLine={false} />
                <YAxis stroke="#888" fontSize={12} allowDecimals={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '10px' }} />
                <Legend pointerEvents="none" />
                <Area type="monotone" dataKey="Present" stroke="#2ea44f" strokeWidth={3} fillOpacity={1} fill="url(#colorPresent)" dot={{ r: 0 }} activeDot={{ r: 6 }} />
                <Area type="monotone" dataKey="Absent" stroke="#f85149" strokeWidth={3} fillOpacity={1} fill="url(#colorAbsent)" dot={{ r: 0 }} activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Modern Circle Graph (Donut Pie Chart) */}
        <div className="graph-container sky-border circle-chart">
          <h3>Attendance Distribution</h3>
          <div style={{ width: '100%', height: 280, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  innerRadius={65}  /* Gihimo natong lungag sa tunga aron mahimo siyang donut style */
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '10px' }} />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* REAL-TIME SCAN ACTIVITY TABLE */}
      <div className="table-container sky-border">
        <div className="table-header">
          <h3>Real-time Scan Activity Logs</h3>
          <span className="live-indicator">● LIVE ANALYSIS</span>
        </div>
        <table className="attendance-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Section</th>
              <th>Subject Code</th>
              <th>Time In</th>
              <th>Time Out</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', color: '#666', padding: '20px' }}>
                  No active scans tracked for this class selection today.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td><strong>{log.name}</strong></td>
                  <td>{log.section}</td>
                  <td><span className="code-badge">{log.subjectCode}</span></td>
                  <td>{log.timeIn}</td>
                  <td><span style={{ color: log.timeOut === "STILL IN" ? '#666' : '#ccc' }}>{log.timeOut}</span></td>
                  <td>
                    <span className={`badge ${log.status === 'IN' ? 'present' : 'absent'}`}>
                      {log.status}
                    </span>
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

export default Dashboard;