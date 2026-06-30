const express = require('express');
const router = express.Router();
const controller = require('../controllers/AttendanceController');

router.post('/markAttendance', controller.markAttendance);
router.get('/report/:student_id', controller.getAllAttendanceReport);

module.exports = router;