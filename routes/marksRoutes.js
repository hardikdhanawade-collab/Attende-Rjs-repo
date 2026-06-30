const express = require('express');
const router = express.Router();
const controller = require('../controllers/marksController');

router.post('/add', controller.addMarks);
router.get('/report', controller.getMarksReport);

module.exports = router;