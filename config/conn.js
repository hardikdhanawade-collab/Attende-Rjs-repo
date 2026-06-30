// var mysql = require('mysql');
// var connection = mysql.createConnection({
//   host: 'localhost',
//   user: 'root',
//   password: '',
//   database: 'attendance_management'
// });

// connection.connect((err) => {
//   if (err) {
//       console.log('Error connecting to Db');
//       return;
//   }
//   console.log('Connection established');
// });
// module.exports= connection;

const sql = require("mssql");

const config = {
  user: "sa",
  password: "admin@123",
  server: "localhost",
  port: 1433,
  database: "attendance_management",
  options: {
    trustServerCertificate: true,
    encrypt: false
  }
};

const pool = new sql.ConnectionPool(config);
const poolConnect = pool.connect();

poolConnect
  .then(() => console.log("✅ SQL Server Connected"))
  .catch((err) => console.error("❌ Database Connection Failed", err));

module.exports = { sql, pool, poolConnect };