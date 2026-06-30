const { sql, pool, poolConnect } = require("../config/conn");

/* ================= ENROLL STUDENT ================= */
module.exports.enrollStudent = async (req, res) => {
    await poolConnect;

    const { student_id, section_id, academic_year_id } = req.body;

    if (!student_id || !section_id || !academic_year_id) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    try {
        const result = await pool.request()
            .input("student_id", sql.Int, student_id)
            .input("section_id", sql.Int, section_id)
            .input("academic_year_id", sql.Int, academic_year_id)
            .query(`
                INSERT INTO enrollments (student_id, section_id, academic_year_id)
                VALUES (@student_id, @section_id, @academic_year_id);
                SELECT SCOPE_IDENTITY() AS enrollment_id;
            `);

        res.status(200).json({
            msg: "Student enrolled successfully",
            enrollment_id: result.recordset[0].enrollment_id
        });

    } catch (err) {
        console.error("Enroll Student Error:", err);
        res.status(500).json({ msg: "Error enrolling student", err });
    }
};

/* ================= GET ALL ENROLLMENTS ================= */
module.exports.getAllEnrollments = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request().query(`
            SELECT 
                e.id,
                e.student_id,
                s.name AS student_name,
                e.section_id,
                sec.name AS section_name,
                e.academic_year_id,
                ay.year_name
            FROM enrollments e
            JOIN students s ON e.student_id = s.id
            JOIN sections sec ON e.section_id = sec.id
            JOIN academic_years ay ON e.academic_year_id = ay.id
            ORDER BY e.id DESC
        `);

        res.status(200).json({
            total: result.recordset.length,
            data: result.recordset
        });

    } catch (err) {
        console.error("Fetch Enrollments Error:", err);
        res.status(500).json({ msg: "Error fetching enrollments", err });
    }
};