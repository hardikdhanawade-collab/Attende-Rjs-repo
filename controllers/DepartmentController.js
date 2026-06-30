const { sql, pool, poolConnect } = require("../config/conn");

/* ================= ADD DEPARTMENT ================= */
exports.addDepartment = async (req, res) => {
    await poolConnect;

    let { name, code, course_id } = req.body;

    if (!name || !code || !course_id) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    name = name.trim();
    code = code.trim();

    try {
        // 🔎 Check duplicate
        const duplicateCheck = await pool.request()
            .input("name", sql.VarChar(100), name)
            .input("code", sql.VarChar(50), code)
            .input("course_id", sql.Int, course_id)
            .query(`
                SELECT id FROM departments
                WHERE (name = @name OR code = @code) AND course_id = @course_id
            `);

        if (duplicateCheck.recordset.length > 0) {
            return res.status(400).json({
                msg: "Department with same name or code already exists in this course"
            });
        }

        // Insert department
        const insertResult = await pool.request()
            .input("name", sql.VarChar(100), name)
            .input("code", sql.VarChar(50), code)
            .input("course_id", sql.Int, course_id)
            .query(`
                INSERT INTO departments (name, code, course_id)
                VALUES (@name, @code, @course_id);
                SELECT SCOPE_IDENTITY() AS department_id;
            `);

        return res.status(201).json({
            msg: "Department added successfully",
            department_id: insertResult.recordset[0].department_id
        });

    } catch (err) {
        console.error("Add Department Error:", err);
        return res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= GET ALL DEPARTMENTS ================= */
exports.getAllDepartments = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request().query(`
            SELECT 
                d.id,
                d.name,
                d.code
               
            FROM departments d
        `);

        return res.status(200).json({
            total: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error("Fetch Departments Error:", err);
        return res.status(500).json({ msg: "Failed to fetch departments", err });
    }
};

/* ================= GET SINGLE DEPARTMENT ================= */
exports.getSingleDepartment = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .query(`
                SELECT d.*, c.name AS course_name
                FROM departments d
                JOIN courses c ON d.course_id = c.id
                WHERE d.id = @id
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ msg: "Department not found" });
        }

        return res.status(200).json(result.recordset[0]);
    } catch (err) {
        console.error("Fetch Single Department Error:", err);
        return res.status(500).json({ msg: "Failed to fetch department", err });
    }
};

/* ================= UPDATE DEPARTMENT ================= */
exports.updateDepartment = async (req, res) => {
    await poolConnect;

    const { id } = req.params;
    let { name, code, course_id } = req.body;

    if (!id || !name || !code || !course_id) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    name = name.trim();
    code = code.trim();

    try {
        // 🔎 Duplicate check except current record
        const duplicateCheck = await pool.request()
            .input("name", sql.VarChar(100), name)
            .input("code", sql.VarChar(50), code)
            .input("course_id", sql.Int, course_id)
            .input("id", sql.Int, id)
            .query(`
                SELECT id FROM departments
                WHERE (name = @name OR code = @code) 
                  AND course_id = @course_id
                  AND id != @id
            `);

        if (duplicateCheck.recordset.length > 0) {
            return res.status(400).json({
                msg: "Department with same name or code already exists"
            });
        }

        // Update department
        const updateResult = await pool.request()
            .input("name", sql.VarChar(100), name)
            .input("code", sql.VarChar(50), code)
            .input("course_id", sql.Int, course_id)
            .input("id", sql.Int, id)
            .query(`
                UPDATE departments
                SET name = @name, code = @code, course_id = @course_id
                WHERE id = @id
            `);

        if (updateResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Department not found" });
        }

        return res.status(200).json({ msg: "Department updated successfully" });

    } catch (err) {
        console.error("Update Department Error:", err);
        return res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= DELETE DEPARTMENT ================= */
exports.deleteDepartment = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    if (!id) {
        return res.status(400).json({ msg: "Department ID is required" });
    }

    try {
        const deleteResult = await pool.request()
            .input("id", sql.Int, id)
            .query("DELETE FROM departments WHERE id = @id");

        if (deleteResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Department not found" });
        }

        return res.status(200).json({ msg: "Department deleted successfully" });
    } catch (err) {
        console.error("Delete Department Error:", err);
        return res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= GET DEPARTMENTS BY COURSE ================= */
exports.getDepartmentsByCourse = async (req, res) => {
    await poolConnect;

    const { courseId } = req.params;

    if (!courseId) {
        return res.status(400).json({ msg: "Course ID is required" });
    }

    try {
        const result = await pool.request()
            .input("courseId", sql.Int, courseId)
            .query(`
                SELECT 
    d.id ,
    d.name ,
    d.code A
FROM Departments d
JOIN Courses c ON c.DepartmentID = d.id
WHERE c.id = @courseId;
            `);

        return res.status(200).json({
            total: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error("Fetch Departments By Course Error:", err);
        return res.status(500).json({ msg: "Error fetching departments", err });
    }
};