const express = require('express');
const router = express.Router();
const controller = require('../controllers/sectionController');

router.post('/addSection', controller.addSection);
router.get('/getSections', controller.getSections);
router.put("/updateSection/:id", controller.updateSection);
router.delete("/deleteSection/:id", controller.deleteSection);
router.get("/getSemesters/:yearId", controller.getSectionsByYear);
module.exports = router;