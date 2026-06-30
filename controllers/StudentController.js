const { sql, pool, poolConnect } = require("../config/conn");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const secretKey = process.env.SECRET_KEY;

/* ================= REGISTER STUDENT ================= */
exports.registerStudent = async (req, res) => {
  await poolConnect;
  console.log(req.body);
  const {
    roll,
    name,
    course,
    email,
    contact,
    branch,
    year,
    semester,
    password,
  } = req.body;

  if (!roll || !name || !course || !email || !password) {
    return res.status(400).json({ msg: "Required fields missing" });
  }

  try {
    // Check if student exists
    const checkResult = await pool
      .request()
      .input("roll", sql.NVarChar, roll)
      .query("SELECT * FROM students WHERE roll = @roll");

    if (checkResult.recordset.length > 0) {
      return res.status(400).json({ msg: "students already registered" });
    }

    const hashedPwd = await bcrypt.hash(password, 10);

    const insertResult = await pool
      .request()
      .input("roll", sql.NVarChar, roll)
      .input("name", sql.NVarChar, name)
      .input("courseid", sql.NVarChar, course)
      .input("email", sql.NVarChar, email)
      .input("contact", sql.NVarChar, contact || null)
      .input("DepartmentId", sql.NVarChar, branch || null)
      .input("YearId", sql.Int, year || null)
      .input("SemesterId", sql.Int, semester || null)
      .input("password", sql.NVarChar, hashedPwd).query(`
                INSERT INTO students (roll, name, courseid, email, contact, DepartmentId, YearId, SemesterId, password)
                VALUES (@roll, @name, @courseid, @email, @contact, @DepartmentId, @YearId, @SemesterId, @password);
                SELECT SCOPE_IDENTITY() AS id;
            `);

    const studentId = insertResult.recordset[0].id;

    // Generate JWT (omit password)
    const tokenPayload = { id: studentId, roll, name, course };
    const token = jwt.sign(tokenPayload, secretKey, { expiresIn: "7d" });

    res.status(201).json({ msg: "Registered successfully", token });
  } catch (err) {
    console.error("Register Student Error:", err);
    res.status(500).json({ msg: "Database error", err });
  }
};

/* ================= LOGIN STUDENT ================= */
exports.loginStudent = async (req, res) => {
  await poolConnect;
  const { roll, password } = req.body;

  if (!roll || !password) {
    return res.status(400).json({ msg: "Roll and password required" });
  }

  try {
    // Fetch student including password
    const result = await pool.request().input("roll", sql.NVarChar, roll)
      .query(`
        SELECT 
          s.id,
          s.name,
          s.roll,
          s.Password,         -- Include password for comparison
          d.name AS department,
          CONCAT(sem.name,'-', sem.semester) AS division,
          c.name AS course,
          CONCAT(ac.year_start, '-', ac.year_end) AS year,
          s.email,
          96 AS attendance
        FROM students s
        JOIN Departments d ON s.DepartmentId = d.id
        JOIN sections sem ON s.SemesterId = sem.id
        JOIN Courses c ON s.CourseId = c.id
        JOIN academic_years ac ON s.YearId = ac.id
        WHERE s.roll = @roll
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({ msg: "User not registered" });
    }

    const student = result.recordset[0];

    // Compare password
    const validPwd = await bcrypt.compare(password, student.Password);
    if (!validPwd) {
      return res.status(401).json({ msg: "Invalid credentials" });
    }

    // Generate JWT
    const tokenPayload = {
      id: student.id,
      roll: student.roll,
      name: student.name,
      course: student.course,
    };
    const token = jwt.sign(tokenPayload, secretKey, { expiresIn: "7d" });

    // Send profile data excluding password
    const profileData = {
      id: student.id,
      name: student.name,
      roll: student.roll,
      department: student.department,
      year: student.year,
      division: student.division,
      email: student.email,
      course: student.course,
      attendance: student.attendance,
    };

    res.status(200).json({
      msg: "Logged in successfully",
      token,
      data: profileData,
    });
  } catch (err) {
    console.error("Login Student Error:", err);
    res.status(500).json({ msg: "Database error", err });
  }
};

/* ================= GET SUBJECTS FOR STUDENT ================= */
exports.getSubjects = async (req, res) => {
  await poolConnect;

  const { branch, semester, course, year } = req.body;

  if (!branch || !semester || !course || !year) {
    return res.status(400).json({ msg: "Required fields missing" });
  }

  try {
    const result = await pool
      .request()
      .input("branch", sql.NVarChar, branch)
      .input("semester", sql.Int, semester)
      .input("course", sql.NVarChar, course)
      .input("year", sql.Int, year).query(`
                SELECT * FROM subjects
                WHERE branch = @branch AND course = @course AND year = @year AND semester = @semester
            `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ msg: "No subjects found" });
    }

    res.status(200).json({ data: result.recordset });
  } catch (err) {
    console.error("Get Subjects Error:", err);
    res.status(500).json({ msg: "Database error", err });
  }
};

/* ================= GET ATTENDANCE ================= */
exports.getAttendance = async (req, res) => {
  await poolConnect;

  const { roll, subject } = req.body;

  if (!roll || !subject) {
    return res.status(400).json({ msg: "Roll and subject required" });
  }

  try {
    const result = await pool
      .request()
      .input("roll", sql.NVarChar, roll)
      .input("subject", sql.NVarChar, subject).query(`
                SELECT * FROM attendance
                WHERE roll = @roll AND subject = @subject
                ORDER BY date DESC
            `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ msg: "No attendance records found" });
    }

    res.status(200).json({ data: result.recordset });
  } catch (err) {
    console.error("Get Attendance Error:", err);
    res.status(500).json({ msg: "Database error", err });
  }
};

module.exports.getStudentsByDepartment = async (req, res) => {
  await poolConnect;

  try {
    const { teacherId, courseId, semesterId, subjectId } = req.body;

    const request = pool.request();

    request.input("TeacherId", sql.Int, teacherId);
    request.input("CourseId", sql.Int, courseId || null);
    request.input("SemesterId", sql.Int, semesterId || null);
    request.input("SubjectId", sql.Int, subjectId || null);

    const result = await request.query(` SELECT 
    t.id AS TeacherId,
    t.name AS TeacherName,

    d.id AS DepartmentId,
    d.name AS DepartmentName,

    c.id AS CourseId,
    c.name AS CourseName,

    sec.id AS SemesterId,
    CONCAT(sec.name,' - ',sec.semester) AS SemesterName,

    sub.id AS SubjectId,
    sub.subject_name AS SubjectName,

    s.id AS StudentId,
    s.Name AS StudentName,
    s.Roll AS RollNumber

FROM Teachers t

INNER JOIN Departments d 
    ON t.department_id = d.id

INNER JOIN Students s 
    ON s.DepartmentId = d.id

LEFT JOIN Courses c 
    ON s.CourseId = c.id

LEFT JOIN Sections sec 
    ON s.SemesterId = sec.id

LEFT JOIN Class_Allocations ca 
    ON ca.section_id = sec.id

LEFT JOIN Subjects sub 
    ON sub.id = ca.subject_id

WHERE t.id = @TeacherId
AND (@CourseId IS NULL OR s.CourseId = @CourseId)
AND (@SemesterId IS NULL OR s.SemesterId = @SemesterId)
AND (@SubjectId IS NULL OR sub.id = @SubjectId)

ORDER BY 
    c.name,
    sec.semester,
    s.Name`);

    res.status(200).json({
      success: true,
      data: result.recordset,
    });
  } catch (error) {
    console.error("Attendance API Error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

module.exports.GetDataForFilterAttendance = async (req, res) => {
  await poolConnect;

  try {
    const { teacherId } = req.params; // get teacher id from route

    if (!teacherId) {
      return res.status(400).json({ error: "TeacherId is required" });
    }

    // Step 1: Get DepartmentId of the teacher
    const deptResult = await pool
      .request()
      .input("teacherId", sql.Int, teacherId).query(`
        SELECT department_id 
        FROM Teachers
        WHERE id = @teacherId
      `);

    if (deptResult.recordset.length === 0) {
      return res.status(404).json({ error: "Teacher not found" });
    }

    const departmentId = deptResult.recordset[0].department_id;

    // Step 2: Get courses, semesters, subjects for that department
    const result = await pool
      .request()
      .input("departmentId", sql.Int, departmentId).query(`
         SELECT 
        c.id AS CourseId,
        c.name as CourseName,
        sem.id AS SemesterId,
        CONCAT(sem.name, ' - ', sem.semester) AS SemesterCourse,
        sub.id AS SubjectId,
        sub.subject_name as SubjectName
      FROM Courses c
      LEFT JOIN Students s ON s.CourseId = c.id
      LEFT JOIN Sections sem ON sem.id = s.SemesterId
      LEFT JOIN Class_Allocations ca ON ca.section_id = sem.id
      LEFT JOIN Subjects sub ON sub.id = ca.subject_id
      WHERE c.DepartmentId = @departmentId
      ORDER BY c.name, sem.name, sub.subject_name;
      `);

    res.status(200).json({ data: result.recordset });
  } catch (err) {
    console.error("Get Filter Data Error:", err);
    res.status(500).json({ error: "Server Error" });
  }
};

module.exports.getStudentReport = async (req, res) => {
  try {
    await poolConnect; // ensure pool is connected

    const teacherId = req.params.teacherId; // teacher ID from URL
    if (!teacherId) {
      return res.status(400).json({ error: "Teacher ID is required" });
    }

    // SQL query
    const query = `
      SELECT 
          s.id,
          s.Roll,
          s.Name,
          c.Name AS CourseName,
          CASE 
              WHEN COUNT(a.status) = 0 THEN 0
              ELSE CAST(SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(a.status) AS INT)
          END AS attendancePercentage
      FROM Students s
      INNER JOIN Courses c ON s.CourseId = c.Id
      LEFT JOIN Attendance a ON s.Id = a.student_id
      WHERE s.DepartmentID = (
          SELECT department_id 
          FROM Teachers 
          WHERE Id = @teacherId
      )
      GROUP BY s.id, s.Roll, s.Name, c.Name
      ORDER BY s.Roll;
    `;

    const result = await pool
      .request()
      .input("teacherId", sql.Int, teacherId)
      .query(query);

    res.status(200).json({ data: result.recordset });
  } catch (error) {
    console.error("Error fetching student report:", error);
    res.status(500).json({ error: "Server error" });
  }
};

module.exports.getStudentDetail = async (req, res) => {
  try {
    await poolConnect;

    const { studentId } = req.params;

    // Fetch student basic info
    const studentResult = await pool
      .request()
      .input("studentId", sql.Int, studentId).query(`
     SELECT 
    s.Id, 
    s.Name, 
    s.Roll, 
    (CAST(y.year_start AS VARCHAR(4)) + '-' + CAST(y.year_end AS VARCHAR(4))) AS Year,  -- Combine start and end year
    (sec.Name + ' ' + CAST(sec.Semester AS VARCHAR(10))) AS Semester,                  -- Cast Semester to string
    c.Name AS Course, 
    d.Name AS Department
FROM Students s
JOIN Courses c ON s.CourseId = c.Id
JOIN Departments d ON s.DepartmentId = d.Id
JOIN academic_years y ON s.YearId = y.Id
JOIN Sections sec ON s.SemesterId = sec.Id
WHERE s.Id = @studentId;

      `);

    if (studentResult.recordset.length === 0)
      return res.status(404).json({ message: "Student not found" });

    const student = studentResult.recordset[0];

    // Fetch subjects with attendance
    const subjectsResult = await pool
      .request()
      .input("studentId", sql.Int, studentId).query(`
          SELECT sub.subject_name AS SubjectName, 
               COUNT(a.Id) AS TotalClasses,
               SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) AS AttendedClasses
        FROM Subjects sub
        JOIN Attendance a ON a.subject_id = sub.Id AND a.student_id = @studentId
        GROUP BY sub.subject_name
      `);

    student.subjects = subjectsResult.recordset.map((s) => ({
      name: s.SubjectName,
      total: s.TotalClasses,
      attended: s.AttendedClasses,
    }));

    res.json({ data: student });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};


module.exports.getStudentAttendance = async (req, res) => {
  try {

    const studentId = req.params.id;

    await poolConnect;

    const result = await pool.request()
      .input("studentId", sql.Int, studentId)
      .query(`
        SELECT 
            s.Id,
            s.Name,
            s.Roll,
            c.Name AS Class,
            a.attendance_date,
            a.Status
        FROM Students s
        LEFT JOIN Attendance a 
            ON s.Id = a.student_id
        LEFT JOIN Courses c
            ON s.CourseId = c.Id
        WHERE s.Id = @studentId
        ORDER BY a.attendance_date
      `);

    const rows = result.recordset;

    if (rows.length === 0) {
      return res.json({
        student: null,
        attendanceRecords: {}
      });
    }

    const student = {
      name: rows[0].Name,
      roll: rows[0].Roll,
      class: rows[0].Class
    };

    const attendanceRecords = {};

    rows.forEach(row => {
      if (row.attendance_date) {
        const date = new Date(row.attendance_date)
          .toISOString()
          .split("T")[0];

        attendanceRecords[date] = row.Status;
      }
    });

    res.json({
      student,
      attendanceRecords
    });

  } catch (error) {
    console.error("Error fetching attendance:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

