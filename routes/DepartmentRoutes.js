const express = require('express');
const router = express.Router();
const controller = require('../controllers/DepartmentController');

router.post('/addDepartment', controller.addDepartment);
router.get('/getAllDepartments', controller.getAllDepartments);
router.get("/getDepartments/:courseId", controller.getDepartmentsByCourse);
router.post('/updateDepartment/:id', controller.updateDepartment);
router.delete('/deleteDepartment/:id', controller.deleteDepartment);

module.exports = router;