const AcademicYear = require("../model/academicYearModel");


// CREATE
module.exports.addAcademicYear = (req, res) => {

    const { year_start, year_end } = req.body;

    if (!year_start || !year_end) {
        return res.status(400).json({ message: "All fields are required" });
    }

    if (year_end <= year_start) {
        return res.status(400).json({
            message: "End year must be greater than Start year"
        });
    }

    AcademicYear.createAcademicYear(req.body, (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
};


// GET
module.exports.getAcademicYears = (req, res) => {
    AcademicYear.getAllAcademicYears((err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
};


// UPDATE
module.exports.updateAcademicYear = (req, res) => {

    const { id } = req.params;
    const { year_start, year_end } = req.body;

    if (year_end <= year_start) {
        return res.status(400).json({
            message: "End year must be greater than Start year"
        });
    }

    AcademicYear.updateAcademicYear(id, req.body, (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
};


// DELETE
module.exports.deleteAcademicYear = (req, res) => {

    const { id } = req.params;

    AcademicYear.deleteAcademicYear(id, (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
};