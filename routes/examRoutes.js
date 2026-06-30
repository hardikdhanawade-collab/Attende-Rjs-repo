const express = require('express');
const router = express.Router();
const controller = require('../controllers/examController');

router.post('/add', controller.addExam);
router.get('/all', controller.getAllExams);

module.exports = router;