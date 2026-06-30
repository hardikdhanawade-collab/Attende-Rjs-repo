const { sql, pool, poolConnect } = require("../config/conn");

/*
========================================
 ALLOCATE CLASS
========================================
*/
module.exports.allocateClass = async (req, res) => {
    await poolConnect;

    const { subject_id, teacher_id, section_id, academic_year_id } = req.body;

    if (!subject_id || !teacher_id || !section_id || !academic_year_id) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    try {
        // 🔎 Check duplicate allocation
        const checkResult = await pool.request()
            .input("subject_id", sql.Int, subject_id)
            .input("teacher_id", sql.Int, teacher_id)
            .input("section_id", sql.Int, section_id)
            .input("academic_year_id", sql.Int, academic_year_id)
            .query(`
                SELECT * FROM class_allocations
                WHERE subject_id = @subject_id
                AND teacher_id = @teacher_id
                AND section_id = @section_id
                AND academic_year_id = @academic_year_id
            `);

        if (checkResult.recordset.length > 0) {
            return res.status(400).json({ msg: "Class already allocated" });
        }

        // Insert allocation
        const insertResult = await pool.request()
            .input("subject_id", sql.Int, subject_id)
            .input("teacher_id", sql.Int, teacher_id)
            .input("section_id", sql.Int, section_id)
            .input("academic_year_id", sql.Int, academic_year_id)
            .query(`
                INSERT INTO class_allocations (subject_id, teacher_id, section_id, academic_year_id)
                VALUES (@subject_id, @teacher_id, @section_id, @academic_year_id);
                
                SELECT SCOPE_IDENTITY() AS allocation_id;
            `);

        res.status(200).json({
            msg: "Class allocated successfully",
            allocation_id: insertResult.recordset[0].allocation_id
        });

    } catch (err) {
        console.error("Allocate Class Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/*
========================================
 GET ALL CLASSES (WITH DETAILS)
========================================
*/
module.exports.getAllClasses = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request().query(`
            SELECT 
                ca.id AS allocation_id,
                sub.subject_name,
                sub.subject_code,
                t.name AS teacher_name,
                sec.name AS section_name,
                sec.semester,
                ay.year_start,
                ay.year_end
            FROM class_allocations ca
            LEFT JOIN subjects sub ON ca.subject_id = sub.id
            LEFT JOIN teachers t ON ca.teacher_id = t.id
            LEFT JOIN sections sec ON ca.section_id = sec.id
            LEFT JOIN academic_years ay ON ca.academic_year_id = ay.id
            ORDER BY ay.year_start DESC
        `);

        res.status(200).json({
            total: result.recordset.length,
            data: result.recordset
        });

    } catch (err) {
        console.error("Get All Classes Error:", err);
        res.status(500).json({ msg: "Error fetching classes", err });
    }
};

/*
========================================
 GET SINGLE CLASS
========================================
*/
module.exports.getSingleClass = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .query(`
                SELECT * FROM class_allocations
                WHERE id = @id
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ msg: "Class not found" });
        }

        res.status(200).json(result.recordset[0]);

    } catch (err) {
        console.error("Get Single Class Error:", err);
        res.status(500).json({ msg: "Error fetching class", err });
    }
};

/*
========================================
 UPDATE CLASS
========================================
*/
module.exports.updateClass = async (req, res) => {
    await poolConnect;

    const { id } = req.params;
    const { subject_id, teacher_id, section_id, academic_year_id } = req.body;

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .input("subject_id", sql.Int, subject_id)
            .input("teacher_id", sql.Int, teacher_id)
            .input("section_id", sql.Int, section_id)
            .input("academic_year_id", sql.Int, academic_year_id)
            .query(`
                UPDATE class_allocations
                SET subject_id = @subject_id,
                    teacher_id = @teacher_id,
                    section_id = @section_id,
                    academic_year_id = @academic_year_id
                WHERE id = @id
            `);

        res.status(200).json({ msg: "Class updated successfully", rowsAffected: result.rowsAffected[0] });

    } catch (err) {
        console.error("Update Class Error:", err);
        res.status(500).json({ msg: "Error updating class", err });
    }
};

/*
========================================
 DELETE CLASS
========================================
*/
module.exports.deleteClass = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .query(`DELETE FROM class_allocations WHERE id = @id`);

        res.status(200).json({ msg: "Class deleted successfully", rowsAffected: result.rowsAffected[0] });

    } catch (err) {
        console.error("Delete Class Error:", err);
        res.status(500).json({ msg: "Error deleting class", err });
    }
};