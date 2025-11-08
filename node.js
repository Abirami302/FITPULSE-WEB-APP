// Import mysql module
const mysql = require('mysql2');

// Create a connection object
const connection = mysql.createConnection({
  host: 'localhost',      // Your database host
  user: 'root',           // Your MySQL username
  password: 'Abiramikondaiyan@123',           // Your MySQL password
  database: 'fitpulse'      // Your database name
});

// Connect to MySQL
connection.connect((err) => {
  if (err) {
    console.error('❌ Database connection failed: ' + err.stack);
    return;
  }
  console.log('✅ Connected to MySQL as ID ' + connection.threadId);
});

// Export the connection (optional if you want to use it in other files)
module.exports = connection;
app.use(express.static('frontend')); // Serve frontend folder
