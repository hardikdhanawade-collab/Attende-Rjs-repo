const { sql, pool, poolConnect } = require("../config/conn");
require("dotenv").config();

/* ================= ADD SUBJECT ================= */
exports.addSubject = async (req, res) => {
    await poolConnect;

    const { subject_code, subject_name, credits, course_id, department_id, semester } = req.body;

    if (!subject_code || !subject_name || !credits || !course_id || !department_id || !semester) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    try {
        const insertResult = await pool.request()
            .input("subject_code", sql.NVarChar, subject_code)
            .input("subject_name", sql.NVarChar, subject_name)
            .input("credits", sql.Int, credits)
            .input("course_id", sql.Int, course_id)
            .input("department_id", sql.Int, department_id)
            .input("semester", sql.Int, semester)
            .query(`
                INSERT INTO subjects (subject_code, subject_name, credits, course_id, department_id, semester)
                VALUES (@subject_code, @subject_name, @credits, @course_id, @department_id, @semester);
                SELECT SCOPE_IDENTITY() AS id;
            `);

        res.status(201).json({
            msg: "Subject added successfully",
            insertedId: insertResult.recordset[0].id
        });

    } catch (err) {
        console.error("Error adding subject:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= GET ALL SUBJECTS ================= */
exports.getAllSubjects = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request().query(`
            SELECT s.*, d.name AS department, c.name AS course
            FROM subjects s
            LEFT JOIN departments d ON s.department_id = d.id
            LEFT JOIN courses c ON s.course_id = c.id
            ORDER BY s.id DESC
        `);

        res.status(200).json({
            count: result.recordset.length,
            data: result.recordset
        });

    } catch (err) {
        console.error("Error fetching subjects:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= UPDATE SUBJECT ================= */
exports.updateSubject = async (req, res) => {
    await poolConnect;

    const { id } = req.params;
    const { subject_code, subject_name, credits, course_id, department_id, semester } = req.body;

    if (!subject_code || !subject_name || !credits || !course_id || !department_id || !semester) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    try {
        const result = await pool.request()
            .input("subject_code", sql.NVarChar, subject_code)
            .input("subject_name", sql.NVarChar, subject_name)
            .input("credits", sql.Int, credits)
            .input("course_id", sql.Int, course_id)
            .input("department_id", sql.Int, department_id)
            .input("semester", sql.Int, semester)
            .input("id", sql.Int, id)
            .query(`
                UPDATE subjects
                SET subject_code = @subject_code,
                    subject_name = @subject_name,
                    credits = @credits,
                    course_id = @course_id,
                    department_id = @department_id,
                    semester = @semester
                WHERE id = @id;
                SELECT @@ROWCOUNT AS affectedRows;
            `);

        if (result.recordset[0].affectedRows === 0) {
            return res.status(404).json({ msg: "Subject not found" });
        }

        res.status(200).json({ msg: "Subject updated successfully" });

    } catch (err) {
        console.error("Error updating subject:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= DELETE SUBJECT ================= */
exports.deleteSubject = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .query(`
                DELETE FROM subjects WHERE id = @id;
                SELECT @@ROWCOUNT AS affectedRows;
            `);

        if (result.recordset[0].affectedRows === 0) {
            return res.status(404).json({ msg: "Subject not found" });
        }

        res.status(200).json({ msg: "Subject deleted successfully" });

    } catch (err) {
        console.error("Error deleting subject:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

module.exports.getStudents = async (req, res) => {
  try {
    await poolConnect;

    const { courseId, semesterId, departmentId, search } = req.query;

    // Base query
    let query = `
      SELECT s.id, s.Name, s.Roll, s.CourseId, s.SemesterId, s.DepartmentId
      FROM Students s
      WHERE 1=1
    `;

    if (courseId) query += ` AND s.CourseId = @courseId`;
    if (semesterId) query += ` AND s.SemesterId = @semesterId`;
    if (departmentId) query += ` AND s.DepartmentId = @departmentId`;
    if (search) query += ` AND s.Name LIKE '%' + @search + '%'`;

    const request = pool.request();
    if (courseId) request.input("courseId", sql.NVarChar, courseId);
    if (semesterId) request.input("semesterId", sql.Int, semesterId);
    if (departmentId) request.input("departmentId", sql.NVarChar, departmentId);
    if (search) request.input("search", sql.NVarChar, search);

    console.log(query)
    const result = await request.query(query);

    res.json({ students: result.recordset });
  } catch (err) {
    console.error("Get Students Error:", err);
    res.status(500).json({ error: "Server Error" });
  }
};