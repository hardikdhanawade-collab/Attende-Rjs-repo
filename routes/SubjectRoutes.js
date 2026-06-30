const express = require('express');
const router = express.Router();
const controller = require('../controllers/SubjectController');

router.post('/add', controller.addSubject);
router.get('/all', controller.getAllSubjects);



module.exports = router;    