const express = require('express');
const router = express.Router();
const controller = require('../controllers/CourseController');
const bodyParser = require('body-parser');
router.use(bodyParser.urlencoded({ extended: false }))

router.post('/addCourse', controller.addCourse);
router.get('/getCourses', controller.getAllCourses);
router.put("/updateCourse/:id", controller.updateCourse);
router.delete("/deleteCourse/:id", controller.deleteCourse);
module.exports = router;