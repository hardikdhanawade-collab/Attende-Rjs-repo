const express = require('express');
const router = express.Router();
const controller = require('../controllers/EnrollmentController');
const bodyParser = require('body-parser');

router.use(bodyParser.urlencoded({ extended: false }));
router.post('/enroll', controller.enrollStudent);
router.get('/all', controller.getAllEnrollments);

module.exports = router;