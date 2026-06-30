const express = require("express");
const app =express();
const cors = require('cors')
const bodyParser = require('body-parser');
const PORT = 5000;
const studentRoutes= require('./routes/StudentRoutes')
const teacherRoutes= require('./routes/TeacherRoutes')
const adminRoutes= require('./routes/AdminRoutes')


const departmentRoutes = require('./routes/DepartmentRoutes');


const subjectRoutes = require('./routes/SubjectRoutes');


const classRoutes = require('./routes/ClassRoutes');


const enrollmentRoutes = require('./routes/EnrollmentRoutes');


const attendanceRoutes = require('./routes/AttendanceRoutes');


const academicYearRoutes = require('./routes/academicYearRoutes');
    
app.use(express());
app.use(cors({origin: true, credentials: true}));
app.use(bodyParser.json());
app.use('/', require('./routes/sectionRoutes'));
app.use('/', require('./routes/examRoutes'));
app.use('/', require('./routes/marksRoutes'));
app.use('/', require('./routes/CourseRoutes'));
app.use('/', academicYearRoutes);
app.use('/',studentRoutes);
app.use('/',teacherRoutes);
app.use('/',adminRoutes);
app.use('/', departmentRoutes);
app.use('/', subjectRoutes);
app.use('/', classRoutes);
app.use('/', enrollmentRoutes);
app.use('/', attendanceRoutes);
app.listen(PORT,()=>{
    console.log("Listening on port ",PORT);
})
