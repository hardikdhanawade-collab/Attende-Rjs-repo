const { sql, pool, poolConnect } = require("../config/conn");

/* ================= ADD SECTION ================= */
exports.addSection = async (req, res) => {
    await poolConnect;

    let { name, semester, department_id, academic_year_id } = req.body;

    if (!name || !semester || !department_id || !academic_year_id) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    name = name.trim();

    try {
        // 🔎 Prevent duplicate section (same name, semester, dept, year)
        const duplicateCheck = await pool.request()
            .input("name", sql.NVarChar, name)
            .input("semester", sql.Int, semester)
            .input("department_id", sql.Int, department_id)
            .input("academic_year_id", sql.Int, academic_year_id)
            .query(`
                SELECT id FROM sections
                WHERE name = @name
                  AND semester = @semester
                  AND department_id = @department_id
                  AND academic_year_id = @academic_year_id
            `);

        if (duplicateCheck.recordset.length > 0) {
            return res.status(400).json({
                msg: "Section already exists for this semester and academic year"
            });
        }

        // Insert section
        const insertResult = await pool.request()
            .input("name", sql.NVarChar, name)
            .input("semester", sql.Int, semester)
            .input("department_id", sql.Int, department_id)
            .input("academic_year_id", sql.Int, academic_year_id)
            .query(`
                INSERT INTO sections (name, semester, department_id, academic_year_id)
                VALUES (@name, @semester, @department_id, @academic_year_id);
                SELECT SCOPE_IDENTITY() AS section_id;
            `);

        res.status(201).json({
            msg: "Section added successfully",
            section_id: insertResult.recordset[0].section_id
        });

    } catch (err) {
        console.error("Add Section Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= GET ALL SECTIONS ================= */
exports.getSections = async (req, res) => {
    await poolConnect;

    try {
        const result = await pool.request().query(`
            SELECT 
                s.id AS section_id,
                s.name AS section_name,
                s.semester,
                d.name AS department_name,
                a.year_start,
                a.year_end,
                CONCAT(a.year_start, '-', a.year_end) AS academic_year
            FROM sections s
            JOIN departments d ON s.department_id = d.id
            JOIN academic_years a ON s.academic_year_id = a.id
            ORDER BY s.id DESC
        `);

        res.status(200).json({
            total: result.recordset.length,
            data: result.recordset
        });

    } catch (err) {
        console.error("Fetch Sections Error:", err);
        res.status(500).json({ msg: "Failed to fetch sections", err });
    }
};

/* ================= GET SINGLE SECTION ================= */
exports.getSingleSection = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const result = await pool.request()
            .input("id", sql.Int, id)
            .query(`
                SELECT 
                    s.id AS section_id,
                    s.name AS section_name,
                    s.semester,
                    d.name AS department_name,
                    a.year_start,
                    a.year_end
                FROM sections s
                JOIN departments d ON s.department_id = d.id
                JOIN academic_years a ON s.academic_year_id = a.id
                WHERE s.id = @id
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ msg: "Section not found" });
        }

        res.status(200).json(result.recordset[0]);

    } catch (err) {
        console.error("Fetch Section Error:", err);
        res.status(500).json({ msg: "Failed to fetch section", err });
    }
};

/* ================= UPDATE SECTION ================= */
exports.updateSection = async (req, res) => {
    await poolConnect;

    const { id } = req.params;
    const { name, semester, department_id, academic_year_id } = req.body;

    if (!name || !semester || !department_id || !academic_year_id) {
        return res.status(400).json({ msg: "All fields are required" });
    }

    try {
        const updateResult = await pool.request()
            .input("name", sql.NVarChar, name.trim())
            .input("semester", sql.Int, semester)
            .input("department_id", sql.Int, department_id)
            .input("academic_year_id", sql.Int, academic_year_id)
            .input("id", sql.Int, id)
            .query(`
                UPDATE sections
                SET name = @name,
                    semester = @semester,
                    department_id = @department_id,
                    academic_year_id = @academic_year_id
                WHERE id = @id
            `);

        if (updateResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Section not found" });
        }

        res.status(200).json({ msg: "Section updated successfully" });

    } catch (err) {
        console.error("Update Section Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= DELETE SECTION ================= */
exports.deleteSection = async (req, res) => {
    await poolConnect;

    const { id } = req.params;

    try {
        const deleteResult = await pool.request()
            .input("id", sql.Int, id)
            .query("DELETE FROM sections WHERE id = @id");

        if (deleteResult.rowsAffected[0] === 0) {
            return res.status(404).json({ msg: "Section not found" });
        }

        res.status(200).json({ msg: "Section deleted successfully" });

    } catch (err) {
        console.error("Delete Section Error:", err);
        res.status(500).json({ msg: "Database error", err });
    }
};

/* ================= GET SECTIONS BY ACADEMIC YEAR ================= */
exports.getSectionsByYear = async (req, res) => {
    await poolConnect;

    const { yearId } = req.params;

    if (!yearId) {
        return res.status(400).json({ msg: "Academic Year ID is required" });
    }

    try {
        const result = await pool.request()
            .input("yearId", sql.Int, yearId)
            .query(` select * from sections`);

        res.status(200).json({
            total: result.recordset.length,
            data: result.recordset
        });

    } catch (err) {
        console.error("Fetch Sections By Year Error:", err);
        res.status(500).json({ msg: "Failed to fetch sections", err });
    }
};