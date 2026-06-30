const express = require('express');
const router = express.Router();
const controller = require('../controllers/ClassController');
const bodyParser = require('body-parser');

router.use(bodyParser.urlencoded({ extended: false }));

router.post('/allocate', controller.allocateClass);
router.get('/all', controller.getAllClasses);

module.exports = router;