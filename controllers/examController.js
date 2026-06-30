const { sql, pool, poolConnect } = require("../config/conn");

/* ================= ADD EXAM ================= */
exports.addExam = async (req, res) => {
    await poolConnect;

    const { class_allocation_id, exam_type, exam_date, total_marks } = req.body;

    if (!class_allocation_id || !exam_type || !exam_date || !total_marks) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    try {
        // 🔎 Prevent duplicate exam (same type for same class on same date)
        const duplicateCheck = await pool.request()
            .input("class_allocation_id", sql.Int, class_allocation_id)
            .input("exam_type", sql.VarChar(50), exam_type)
            .input("exam_date", sql.Date, exam_date)
            .query(`
                SELECT id FROM exams
                WHERE class_allocation_id = @class_allocation_id
                  AND exam_type = @exam_type
                  AND exam_date = @exam_date
            `);

        if (duplicateCheck.recordset.length > 0) {
            return res.status(400).json({
                msg: "Exam already created for this class on this date"
            });
        }

        // Insert exam
        const insertResult = await pool.request()
            .input("class_allocation_id", sql.Int, class_allocation_id)
            .input("exam_type", sql.VarChar(50), exam_type)
            .input("exam_date", sql.Date, exam_date)
            .input("total_marks", sql.Int, total_marks)
            .query(`
                INSERT INTO exams (class_allocation_id, exam_type, exam_date, total_marks)
                VALUES (@class_allocation_id, @exam_type, @exam_date, @total_marks);
                SELECT SCOPE_IDENTITY() AS exam_id;
            `);

        res.status(201).json({
            msg: "Exam created successfully",
            exam_id: insertResult.recordset[0].exam_id
        });

    } catch (err) {
        console.error("Add Exam Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= GET ALL EXAMS ================= */
exports.getAllExams = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request().query(`
            SELECT 
                e.id AS exam_id,
                e.exam_type,
                e.exam_date,
                e.total_marks,
                sub.subject_name,
                sub.subject_code,
                sec.name AS section_name,
                t.name AS teacher_name
            FROM exams e
            JOIN class_allocations ca ON e.class_allocation_id = ca.id
            JOIN subjects sub ON ca.subject_id = sub.id
            JOIN sections sec ON ca.section_id = sec.id
            JOIN teachers t ON ca.teacher_id = t.id
            ORDER BY e.exam_date DESC
        `);

        res.status(200).json({
            total: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error("Fetch Exams Error:", err);
        res.status(500).json({ msg: "Failed to fetch exams", err });
    }
};

/* ================= GET SINGLE EXAM ================= */
exports.getSingleExam = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .query("SELECT * FROM exams WHERE id = @id");

        if (result.recordset.length === 0) {
            return res.status(404).json({ msg: "Exam not found" });
        }

        res.status(200).json(result.recordset[0]);
    } catch (err) {
        console.error("Fetch Single Exam Error:", err);
        res.status(500).json({ msg: "Failed to fetch exam", err });
    }
};

/* ================= UPDATE EXAM ================= */
exports.updateExam = async (req, res) => {
    await poolConnect;

    const { id } = req.params;
    const { exam_type, exam_date, total_marks } = req.body;

    if (!exam_type || !exam_date || !total_marks) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    try {
        const updateResult = await pool.request()
            .input("exam_type", sql.VarChar(50), exam_type)
            .input("exam_date", sql.Date, exam_date)
            .input("total_marks", sql.Int, total_marks)
            .input("id", sql.Int, id)
            .query(`
                UPDATE exams
                SET exam_type = @exam_type,
                    exam_date = @exam_date,
                    total_marks = @total_marks
                WHERE id = @id
            `);

        if (updateResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Exam not found" });
        }

        res.status(200).json({ msg: "Exam updated successfully" });
    } catch (err) {
        console.error("Update Exam Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= DELETE EXAM ================= */
exports.deleteExam = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const deleteResult = await pool.request()
            .input("id", sql.Int, id)
            .query("DELETE FROM exams WHERE id = @id");

        if (deleteResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Exam not found" });
        }

        res.status(200).json({ msg: "Exam deleted successfully" });
    } catch (err) {
        console.error("Delete Exam Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};