const { sql, pool, poolConnect } = require("../config/conn");

/*
========================================
 MARK ATTENDANCE
========================================
*/


/**
 * POST /attendance/mark
 * Body: { teacher_id, student_id, subject_id, status, attendance_date }
 */
module.exports.markAttendance = async (req, res) => {
  try {
    await poolConnect;

    const { teacherId, studentId, subjectId, status, attendanceDate } = req.body;
    console.log(req.body)

    if (!teacherId || !studentId || !subjectId || !status || !attendanceDate) {
      return res.status(400).json({ error: "All fields are required" });
    }

    // Check if attendance already exists for this student, subject, and date
    const existingResult = await pool.request()
      .input("student_id", sql.Int, studentId)
      .input("subject_id", sql.Int, subjectId)
      .input("attendance_date", sql.Date, attendanceDate)
      .query(`
        SELECT student_id FROM attendance
        WHERE student_id = @student_id
          AND subject_id = @subject_id
          AND attendance_date = CAST(GETDATE() AS DATE)
      `);

    if (existingResult.recordset.length > 0) {
      // Update existing attendance
      await pool.request()
        .input("student_id", sql.Int, studentId)
        .input("status", sql.NVarChar, status)
        .input("attendance_time", sql.Time, new Date())
        .query(`
          UPDATE attendance
SET status = @status,
    attendance_time = CAST(GETDATE() AS TIME)
WHERE student_id = @student_id;
        `);
      return res.json({ message: "Attendance updated successfully" });
    }

    // Insert new attendance

    const now = new Date();
const time =
  now.getHours().toString().padStart(2, "0") +
  ":" +
  now.getMinutes().toString().padStart(2, "0") +
  ":" +
  now.getSeconds().toString().padStart(2, "0");
  console.log(time)

    await pool.request()
      .input("student_id", sql.Int, studentId)
      .input("subject_id", sql.Int, subjectId)
      .input("teacher_id", sql.Int, teacherId)
      .input("status", sql.NVarChar, status)
      .input("attendance_date", sql.Date, attendanceDate)
.input("attendance_time", sql.Time, new Date)
      .query(`
        INSERT INTO attendance (student_id, subject_id, teacher_id, status, attendance_date, attendance_time)
        VALUES (@student_id, @subject_id, @teacher_id, @status, 	getDate(), CAST(GETDATE() AS TIME))
      `);

    res.json({ message: "Attendance marked successfully" });

  } catch (error) {
    console.error("Mark Attendance Error:", error);
    res.status(500).json({ error: "Server Error" });
  }
};
/*
========================================
 GET ALL ATTENDANCE REPORT
========================================
*/
module.exports.getAllAttendanceReport = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request().query(`
            SELECT 
                a.id AS attendance_id,
                s.id AS student_id,
                s.name AS student_name,
                sec.name AS section_name,
                sub.name AS subject_name,
                a.status,
                a.attendance_date
            FROM attendance a
            JOIN enrollments e ON a.enrollment_id = e.id
            JOIN students s ON e.student_id = s.id
            JOIN sections sec ON s.section_id = sec.id
            JOIN class_allocations ca ON a.class_allocation_id = ca.id
            JOIN subjects sub ON ca.subject_id = sub.id
            ORDER BY a.attendance_date DESC
        `);

        res.status(200).json({
            total_records: result.recordset.length,
            data: result.recordset
        });

    } catch (err) {
        console.error("Attendance Report Error:", err);
        res.status(500).json({ msg: "Error fetching attendance report" });
    }
};

/*
========================================
 DELETE ATTENDANCE
========================================
*/
module.exports.deleteAttendance = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .query(`DELETE FROM attendance WHERE id = @id`);

        res.status(200).json({
            msg: "Attendance deleted successfully",
            rowsAffected: result.rowsAffected[0]
        });

    } catch (err) {
        console.error("Delete Error:", err);
        res.status(500).json({ msg: "Error deleting attendance" });
    }
};

/*
========================================
 UPDATE ATTENDANCE STATUS
========================================
*/
module.exports.updateAttendance = async (req, res) => {
    await poolConnect;

    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
        return res.status(400).json({ msg: "Status is required" });
    }

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .input("status", sql.VarChar(50), status)
            .query(`
                UPDATE attendance
                SET status = @status
                WHERE id = @id
            `);

        res.status(200).json({
            msg: "Attendance updated successfully",
            rowsAffected: result.rowsAffected[0]
        });

    } catch (err) {
        console.error("Update Error:", err);
        res.status(500).json({ msg: "Error updating attendance" });
    }
};