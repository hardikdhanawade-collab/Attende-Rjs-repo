const express = require("express");
const router = express.Router();
const controller = require("../controllers/academicYearController");
const bodyParser = require('body-parser');
router.use(bodyParser.urlencoded({ extended: false }))
router.post("/addAcademicYear", controller.addAcademicYear);
router.get("/getAcademicYears", controller.getAcademicYears);
router.put("/update/:id", controller.updateAcademicYear);
router.delete("/delete/:id", controller.deleteAcademicYear);

module.exports = router;