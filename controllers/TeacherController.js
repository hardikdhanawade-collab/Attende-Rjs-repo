const { sql, pool, poolConnect } = require("../config/conn");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const secretKey = process.env.SECRET_KEY;

/* ================= REGISTER TEACHER ================= */
module.exports.registerTeacher = async (req, res) => {
    await poolConnect;
    const { name, email, contact, branch, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ msg: "Required fields missing" });
    }

    try {
        // Check if email already exists
        const checkResult = await pool.request()
            .input("email", sql.NVarChar, email)
            .query("SELECT * FROM teachers WHERE email = @email");

        if (checkResult.recordset.length > 0) {
            return res.status(400).json({ msg: "User already registered" });
        }

        const hashedPwd = await bcrypt.hash(password, 10);

        const insertResult = await pool.request()
            .input("name", sql.NVarChar, name)
            .input("email", sql.NVarChar, email)
            .input("contact", sql.NVarChar, contact)
            .input("branch", sql.NVarChar, branch)
            .input("password", sql.NVarChar, hashedPwd)
            .query(`
                INSERT INTO teachers (name, email, contact, department_id, password)
                VALUES (@name, @email, @contact, @branch, @password);
                SELECT SCOPE_IDENTITY() AS id;
            `);

        const teacherId = insertResult.recordset[0].id;
        const token = jwt.sign({ id: teacherId, name, email, branch }, secretKey, { expiresIn: '7d' });

        res.status(201).json({ msg: "Registered successfully", token });

    } catch (err) {
        console.error("Register Teacher Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= LOGIN TEACHER ================= */
module.exports.loginTeacher = async (req, res) => {
  await poolConnect;
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ msg: "Email and password required" });
  }

  try {
    // Fetch teacher
    const result = await pool.request()
      .input("email", sql.NVarChar, email)
      .query("SELECT * FROM teachers WHERE email = @email");

    if (result.recordset.length === 0) {
      return res.status(401).json({ msg: "User not registered" });
    }

    const teacher = result.recordset[0];

    // Validate password
    const isValid = await bcrypt.compare(password, teacher.password);
    if (!isValid) {
      return res.status(401).json({ msg: "Invalid credentials" });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: teacher.id, name: teacher.name, email: teacher.email, branch: teacher.branch },
      secretKey,
      { expiresIn: "7d" }
    );

    // Fetch teacher profile info
    const profileResult = await pool.request()
      .input("teacher_id", sql.Int, teacher.id)
      .query(`
        SELECT 
    t.id, 
    t.name, 
    t.email, 
    t.contact, 
    d.name AS department,
    t.experience_years,
    STRING_AGG(s.subject_name, ', ') AS subjects
FROM teachers t
LEFT JOIN class_allocations c ON c.teacher_id = t.id
LEFT JOIN departments d ON t.department_id = d.id
LEFT JOIN subjects s ON s.id = c.subject_id
WHERE t.id = @teacher_id
GROUP BY t.id, t.name, t.email, t.contact, t.department_id, t.experience_years, d.name;
      `);

    const teacherProfile = profileResult.recordset[0];

    // Return JWT + profile
    res.status(200).json({
      msg: "Logged in successfully",
      token,
      teacherProfile,
    });

  } catch (err) {
    console.error("Login Teacher Error:", err);
    res.status(500).json({ msg: "Database error", err });
  }
};

/* ================= GET SUBJECTS BY COURSE ================= */
module.exports.getSubjByCourse = async (req, res) => {
    await poolConnect;
    const { teacher_id, course, year } = req.body;

    try {
        const result = await pool.request()
            .input("teacher_id", sql.Int, teacher_id)
            .input("course", sql.NVarChar, course)
            .input("year", sql.Int, year)
            .query(`
                SELECT * FROM subjects 
                WHERE teacher_id = @teacher_id AND course = @course AND year = @year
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

/* ================= GET STUDENTS BY SUBJECT ================= */
module.exports.getStudentsBySubject = async (req, res) => {
    await poolConnect;
    const { course, year, semester, branch } = req.body;

    try {
        const result = await pool.request()
            .input("course", sql.NVarChar, course)
            .input("year", sql.Int, year)
            .input("semester", sql.Int, semester)
            .input("branch", sql.NVarChar, branch)
            .query(`
                SELECT * FROM student 
                WHERE course = @course AND year = @year AND semester = @semester AND branch = @branch
                ORDER BY roll ASC
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ msg: "No students found" });
        }

        res.status(200).json({ data: result.recordset });

    } catch (err) {
        console.error("Get Students Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= TAKE ATTENDANCE ================= */
module.exports.takeAttendance = async (req, res) => {
    await poolConnect;
    const { subject, year, semester, attendance } = req.body;

    if (!attendance || attendance.length === 0) {
        return res.status(400).json({ msg: "Attendance data required" });
    }

    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // YYYY-MM-DD

    try {
        // Check if attendance already exists for first student (to avoid duplicates)
        const checkResult = await pool.request()
            .input("roll", sql.NVarChar, attendance[0].roll)
            .input("semester", sql.Int, semester)
            .input("year", sql.Int, year)
            .input("subject", sql.NVarChar, subject)
            .query(`
                SELECT * FROM attendance 
                WHERE roll = @roll AND semester = @semester AND year = @year AND subject = @subject AND date = @date
            `, { date: formattedDate });

        if (checkResult.recordset.length > 0) {
            return res.status(400).json({ msg: "Attendance already recorded today!" });
        }

        // Insert attendance
        for (let a of attendance) {
            await pool.request()
                .input("roll", sql.NVarChar, a.roll)
                .input("year", sql.Int, year)
                .input("semester", sql.Int, semester)
                .input("subject", sql.NVarChar, subject)
                .input("status", sql.NVarChar, a.status)
                .input("date", sql.Date, formattedDate)
                .query(`
                    INSERT INTO attendance (roll, year, semester, subject, status, date)
                    VALUES (@roll, @year, @semester, @subject, @status, @date)
                `);
        }

        res.status(200).json({ msg: "Attendance recorded successfully" });

    } catch (err) {
        console.error("Take Attendance Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= GET ATTENDANCE BY SUBJECT ================= */
module.exports.getAttendanceBySubject = async (req, res) => {
    await poolConnect;
    const { course, year, subject } = req.body;

    try {
        // Get students
        const studentsResult = await pool.request()
            .input("course", sql.NVarChar, course)
            .input("year", sql.Int, year)
            .query(`
                SELECT roll, name FROM student 
                WHERE course = @course AND year = @year
                ORDER BY roll ASC
            `);

        const resData = [];
        for (let student of studentsResult.recordset) {
            const attResult = await pool.request()
                .input("roll", sql.NVarChar, student.roll)
                .input("subject", sql.NVarChar, subject)
                .input("year", sql.Int, year)
                .query(`
                    SELECT id, date, status FROM attendance
                    WHERE roll = @roll AND subject = @subject AND year = @year
                    ORDER BY date DESC
                `);

            resData.push({
                roll: student.roll,
                name: student.name,
                attendance: attResult.recordset
            });
        }

        res.status(200).json({ data: resData });

    } catch (err) {
        console.error("Get Attendance Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= UPDATE ATTENDANCE ================= */
module.exports.updateAttendance = async (req, res) => {
    await poolConnect;
    const { id, status } = req.body;

    if (!id || !status) {
        return res.status(400).json({ msg: "ID and status required" });
    }

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .input("status", sql.NVarChar, status)
            .query(`
                UPDATE attendance SET status = @status WHERE id = @id;
                SELECT @@ROWCOUNT AS affectedRows;
            `);

        if (result.recordset[0].affectedRows === 0) {
            return res.status(404).json({ msg: "Attendance record not found" });
        }

        res.status(200).json({ msg: "Attendance updated successfully" });

    } catch (err) {
        console.error("Update Attendance Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};


/* ================= GET ALL TEACHER DETAILS ================= */
module.exports.getAllTeacherDetails = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request()
            .query(`
                SELECT 
                    t.id,
                    t.name,
                    d.name AS department,
                    s.subject_name AS subject,
                    t.email,
                    t.experience_years AS experience
                FROM [dbo].[teachers] t
                JOIN [dbo].[Departments] d ON t.department_id = d.id
                JOIN [dbo].[subjects] s ON t.department_id = s.id
                ORDER BY t.id ASC

            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ msg: "No teachers found" });
        }

        res.status(200).json({ data: result.recordset });

    } catch (err) {
        console.error("Get All Teacher Details Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};