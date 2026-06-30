// controllers/dashboardController.js
const { sql, pool, poolConnect } = require("../config/conn");
require("dotenv").config();

module.exports.getDashboardData = async (req, res) => {
  const teacherId = req.params.teacherId;

  if (!teacherId) {
    return res.status(400).json({ message: "TeacherId is required" });
  }

  try {
    // Ensure connection pool is ready
    await poolConnect;

    // 1️⃣ Total students
    const totalStudentsResult = await pool
      .request()
      .input("teacherId", sql.Int, teacherId).query(`
        SELECT COUNT(*) AS totalStudents FROM Students s
        WHERE s.DepartmentId = (
             SELECT DepartmentId
             FROM teachers
             WHERE id = @teacherId
);

      `);
    const totalStudents = totalStudentsResult.recordset[0].totalStudents || 0;

    // 2️⃣ Today's present students
    const today = new Date();
    const dateString = today.toISOString().split("T")[0]; // YYYY-MM-DD
    const presentTodayResult = await pool
      .request()
      .input("teacherId", sql.Int, teacherId)
      .input("date", sql.Date, dateString).query(`
        SELECT COUNT(*) AS presentToday
        FROM Attendance
        WHERE teacher_id = @teacherId AND attendance_date = CAST(GETDATE() AS DATE) AND Status = 'Present'
      `);
    const presentToday = presentTodayResult.recordset[0].presentToday || 0;

    // 3️⃣ Average attendance
    const avgAttendanceResult = await pool
      .request()
      .input("teacherId", sql.Int, teacherId).query(`
        SELECT AVG(CAST(CASE WHEN Status='Present' THEN 1 ELSE 0 END AS FLOAT)) * 100 AS avgAttendance
        FROM Attendance
        WHERE teacher_id = @teacherId
      `);
    const avgAttendance = avgAttendanceResult.recordset[0].avgAttendance
      ? avgAttendanceResult.recordset[0].avgAttendance.toFixed(0) + "%"
      : "0%";

    // 4️⃣ Total classes
    const totalClassesResult = await pool
      .request()
      .input("teacherId", sql.Int, teacherId).query(`
        SELECT COUNT(DISTINCT attendance_date) AS totalClasses
        FROM Attendance
        WHERE teacher_id = @teacherId
      `);
    const totalClasses = totalClassesResult.recordset[0].totalClasses || 0;

    // 5️⃣ Weekly attendance (last 7 days)
    const weeklyResult = await pool
      .request()
      .input("teacherId", sql.Int, teacherId).query(`
        SELECT FORMAT(attendance_date,'ddd') AS day,
               AVG(CAST(CASE WHEN Status='Present' THEN 1 ELSE 0 END AS FLOAT)) * 100 AS attendance
        FROM Attendance
        WHERE teacher_id = @teacherId AND attendance_date >= DATEADD(day, -6, GETDATE())
        GROUP BY attendance_date
        ORDER BY attendance_date
      `);
    const weekly = weeklyResult.recordset.map((r) => ({
      day: r.day,
      attendance: Math.round(r.attendance),
    }));

    // 6️⃣ Subject-wise attendance
    const subjectResult = await pool
      .request()
      .input("teacherId", sql.Int, teacherId).query(`
        SELECT s.subject_name,
               AVG(CAST(CASE WHEN a.Status='Present' THEN 1 ELSE 0 END AS FLOAT)) * 100 AS attendance
        FROM Attendance a
        JOIN Subjects s ON a.subject_id = s.id
        WHERE a.teacher_id = @teacherId
        GROUP BY s.subject_name
      `);
    const subjects = subjectResult.recordset.map((r) => ({
      subject: r.SubjectName,
      attendance: Math.round(r.attendance),
    }));

    // ✅ Send response
    res.status(200).json({
      totalStudents,
      presentToday,
      avgAttendance,
      totalClasses,
      weekly,
      subjects,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server Error" });
  }
};
