const { sql, pool, poolConnect } = require("../config/conn");


// CREATE
module.exports.createAcademicYear = async (data, callback) => {
    try {
        await poolConnect;  // wait for connection

        const { year_start, year_end, is_active } = data;

        const check = await pool.request()
            .input("year_start", sql.Int, year_start)
            .input("year_end", sql.Int, year_end)
            .query(`
                SELECT * FROM academic_years
                WHERE year_start = @year_start
                AND year_end = @year_end
            `);

        if (check.recordset.length > 0) {
            return callback({ message: "Academic Year Already Exists" });
        }

        if (is_active == 1) {
            await pool.request()
                .query("UPDATE academic_years SET is_active = 0");
        }

        await pool.request()
            .input("year_start", sql.Int, year_start)
            .input("year_end", sql.Int, year_end)
            .input("is_active", sql.Bit, is_active)
            .query(`
                INSERT INTO academic_years (year_start, year_end, is_active)
                VALUES (@year_start, @year_end, @is_active)
            `);

        callback(null, { message: "Academic Year Created Successfully" });

    } catch (err) {
        callback(err);
    }
};


// GET ALL
module.exports.getAllAcademicYears = async (callback) => {
    try {
        await poolConnect;   // IMPORTANT

        const result = await pool.request()
            .query("SELECT * FROM academic_years ORDER BY year_start DESC");

        callback(null, result.recordset);

    } catch (err) {
        callback(err);
    }
};


// UPDATE
module.exports.updateAcademicYear = async (id, data, callback) => {
    try {
        await poolConnect;

        const { year_start, year_end, is_active } = data;

        if (is_active == 1) {
            await pool.request()
                .query("UPDATE academic_years SET is_active = 0");
        }

        await pool.request()
            .input("id", sql.Int, id)
            .input("year_start", sql.Int, year_start)
            .input("year_end", sql.Int, year_end)
            .input("is_active", sql.Bit, is_active)
            .query(`
                UPDATE academic_years
                SET year_start = @year_start,
                    year_end = @year_end,
                    is_active = @is_active
                WHERE id = @id
            `);

        callback(null, { message: "Academic Year Updated Successfully" });

    } catch (err) {
        callback(err);
    }
};


// DELETE
module.exports.deleteAcademicYear = async (id, callback) => {
    try {
        await poolConnect;

        await pool.request()
            .input("id", sql.Int, id)
            .query("DELETE FROM academic_years WHERE id = @id");

        callback(null, { message: "Academic Year Deleted Successfully" });

    } catch (err) {
        callback(err);
    }
};