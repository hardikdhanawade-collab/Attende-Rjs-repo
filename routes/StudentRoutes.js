const app = require('express');
const router = app.Router();
const {registerStudent ,loginStudent,getSubjects,getAttendance , GetDataForFilterAttendance,getStudentsByDepartment,getStudentReport,getStudentDetail,getStudentAttendance} = require('../controllers/StudentController');

// console.log("Reg stud: ",registerStudent)
router.post('/registerStudent',registerStudent);
router.post('/loginStudent',loginStudent);
router.post('/getSubjects',getSubjects);
router.post('/getattendance',getAttendance);
router.get('/GetDataForFileterAttendance/:teacherId', GetDataForFilterAttendance)

router.post('/getStudentsByDepartment', getStudentsByDepartment)

router.get("/studentsReport/:teacherId", getStudentReport);
router.get("/student/:studentId", getStudentDetail);
router.get("/getStudentAttendance/:id", getStudentAttendance);


module.exports=router;