const { sql, pool, poolConnect } = require("../config/conn");

/* ================= ADD MARKS ================= */
exports.addMarks = async (req, res) => {
    await poolConnect;

    const { exam_id, enrollment_id, marks_obtained } = req.body;

    if (!exam_id || !enrollment_id || marks_obtained == null) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    try {
        // 🔎 Check if marks already entered
        const duplicateCheck = await pool.request()
            .input("exam_id", sql.Int, exam_id)
            .input("enrollment_id", sql.Int, enrollment_id)
            .query(`
                SELECT id FROM marks
                WHERE exam_id = @exam_id AND enrollment_id = @enrollment_id
            `);

        if (duplicateCheck.recordset.length > 0) {
            return res.status(400).json({
                msg: "Marks already added for this student in this exam"
            });
        }

        // 🔎 Get total marks from exam
        const totalQuery = await pool.request()
            .input("exam_id", sql.Int, exam_id)
            .query(`SELECT total_marks FROM exams WHERE id = @exam_id`);

        if (totalQuery.recordset.length === 0) {
            return res.status(400).json({ msg: "Invalid exam ID" });
        }

        const totalMarks = totalQuery.recordset[0].total_marks;

        if (marks_obtained > totalMarks) {
            return res.status(400).json({
                msg: `Marks cannot exceed total marks (${totalMarks})`
            });
        }

        // Insert marks
        const insertResult = await pool.request()
            .input("exam_id", sql.Int, exam_id)
            .input("enrollment_id", sql.Int, enrollment_id)
            .input("marks_obtained", sql.Int, marks_obtained)
            .query(`
                INSERT INTO marks (exam_id, enrollment_id, marks_obtained)
                VALUES (@exam_id, @enrollment_id, @marks_obtained);
                SELECT SCOPE_IDENTITY() AS marks_id;
            `);

        res.status(201).json({
            msg: "Marks added successfully",
            marks_id: insertResult.recordset[0].marks_id
        });

    } catch (err) {
        console.error("Add Marks Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= GET MARKS REPORT ================= */
exports.getMarksReport = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request().query(`
            SELECT 
                s.name AS student_name,
                sub.subject_name,
                e.exam_type,
                e.total_marks,
                m.marks_obtained,
                ROUND((CAST(m.marks_obtained AS FLOAT) / e.total_marks) * 100, 2) AS percentage,
                CASE 
                    WHEN (CAST(m.marks_obtained AS FLOAT) / e.total_marks) * 100 >= 90 THEN 'A+'
                    WHEN (CAST(m.marks_obtained AS FLOAT) / e.total_marks) * 100 >= 75 THEN 'A'
                    WHEN (CAST(m.marks_obtained AS FLOAT) / e.total_marks) * 100 >= 60 THEN 'B'
                    WHEN (CAST(m.marks_obtained AS FLOAT) / e.total_marks) * 100 >= 50 THEN 'C'
                    ELSE 'F'
                END AS grade
            FROM marks m
            JOIN exams e ON m.exam_id = e.id
            JOIN enrollments en ON m.enrollment_id = en.id
            JOIN students s ON en.student_id = s.id
            JOIN class_allocations ca ON e.class_allocation_id = ca.id
            JOIN subjects sub ON ca.subject_id = sub.id
            ORDER BY s.name ASC
        `);

        res.status(200).json({
            total_records: result.recordset.length,
            data: result.recordset
        });

    } catch (err) {
        console.error("Fetch Marks Report Error:", err);
        res.status(500).json({ msg: "Failed to fetch marks report", err });
    }
};

/* ================= UPDATE MARKS ================= */
exports.updateMarks = async (req, res) => {
    await poolConnect;

    const { id } = req.params;
    const { marks_obtained } = req.body;

    if (marks_obtained == null) {
        return res.status(400).json({ msg: "Marks are required" });
    }

    try {
        const updateResult = await pool.request()
            .input("marks_obtained", sql.Int, marks_obtained)
            .input("id", sql.Int, id)
            .query(`
                UPDATE marks
                SET marks_obtained = @marks_obtained
                WHERE id = @id
            `);

        if (updateResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Marks record not found" });
        }

        res.status(200).json({ msg: "Marks updated successfully" });

    } catch (err) {
        console.error("Update Marks Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= DELETE MARKS ================= */
exports.deleteMarks = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const deleteResult = await pool.request()
            .input("id", sql.Int, id)
            .query("DELETE FROM marks WHERE id = @id");

        if (deleteResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Marks record not found" });
        }

        res.status(200).json({ msg: "Marks deleted successfully" });

    } catch (err) {
        console.error("Delete Marks Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};