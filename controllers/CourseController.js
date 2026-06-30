const { sql, pool, poolConnect } = require("../config/conn");

/* ================= ADD COURSE ================= */
module.exports.addCourse = async (req, res) => {
    await poolConnect;

    let { name } = req.body;

    if (!name || name.trim() === "") {
        return res.status(400).json({ msg: "Course name is required" });
    }
    name = name.trim();

    try {
        // Check duplicate
        const checkResult = await pool.request()
            .input("name", sql.VarChar(100), name)
            .query("SELECT id FROM courses WHERE name = @name");

        if (checkResult.recordset.length > 0) {
            return res.status(400).json({ msg: "Course already exists" });
        }

        // Insert course
        const insertResult = await pool.request()
            .input("name", sql.VarChar(100), name)
            .query(`
                INSERT INTO courses (name) VALUES (@name);
                SELECT SCOPE_IDENTITY() AS course_id;
            `);

        return res.status(201).json({
            msg: "Course added successfully",
            course_id: insertResult.recordset[0].course_id
        });

    } catch (err) {
        console.error("Add Course Error:", err);
        return res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= GET ALL COURSES ================= */
module.exports.getAllCourses = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request().query("SELECT * FROM courses ORDER BY id DESC");
        return res.status(200).json({
            total: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error("Fetch All Courses Error:", err);
        return res.status(500).json({ msg: "Failed to fetch courses", err });
    }
};

/* ================= GET SINGLE COURSE ================= */
module.exports.getSingleCourse = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .query("SELECT * FROM courses WHERE id = @id");

        if (result.recordset.length === 0) {
            return res.status(404).json({ msg: "Course not found" });
        }

        return res.status(200).json(result.recordset[0]);
    } catch (err) {
        console.error("Fetch Single Course Error:", err);
        return res.status(500).json({ msg: "Failed to fetch course", err });
    }
};

/* ================= UPDATE COURSE ================= */
module.exports.updateCourse = async (req, res) => {
    await poolConnect;

    const { id } = req.params;
    let { name } = req.body;

    if (!name || name.trim() === "") {
        return res.status(400).json({ msg: "Course name is required" });
    }
    name = name.trim();

    try {
        // Check duplicate except current id
        const duplicateResult = await pool.request()
            .input("name", sql.VarChar(100), name)
            .input("id", sql.Int, id)
            .query("SELECT id FROM courses WHERE name = @name AND id != @id");

        if (duplicateResult.recordset.length > 0) {
            return res.status(400).json({ msg: "Course name already exists" });
        }

        // Update course
        const updateResult = await pool.request()
            .input("name", sql.VarChar(100), name)
            .input("id", sql.Int, id)
            .query("UPDATE courses SET name = @name WHERE id = @id");

        if (updateResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Course not found" });
        }

        return res.status(200).json({ msg: "Course updated successfully" });

    } catch (err) {
        console.error("Update Course Error:", err);
        return res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= DELETE COURSE ================= */
module.exports.deleteCourse = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const deleteResult = await pool.request()
            .input("id", sql.Int, id)
            .query("DELETE FROM courses WHERE id = @id");

        if (deleteResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Course not found" });
        }

        return res.status(200).json({ msg: "Course deleted successfully" });

    } catch (err) {
        console.error("Delete Course Error:", err);
        return res.status(500).json({ msg: "Database error", err });
    }
};