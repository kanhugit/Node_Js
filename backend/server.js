const express = require("express");
const multer = require("multer");
const mysql = require("mysql2/promise");
const xlsx = require("xlsx");
const cors = require("cors");
const bcrypt = require("bcryptjs");

const app = express();
const port = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MySQL connection pool
const pool = mysql.createPool({
  host: "localhost",
  user: "root", // replace with your MySQL username
  password: "Kanha@123", // replace with your MySQL password
  database: "student_management",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Multer configuration for file upload
const upload = multer({ dest: "uploads/" });

// Generate random password
function generatePassword() {
  const length = 8;
  const charset =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let password = "";
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    password += charset[randomIndex];
  }
  return password;
}

// Generate username from name
function generateUsername(name) {
  const cleanName = name.replace(/\s+/g, "").toLowerCase();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `${cleanName}${randomSuffix}`;
}

// Upload and process Excel file
app.post("/api/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Read the Excel file
    const workbook = xlsx.readFile(req.file.path);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = xlsx.utils.sheet_to_json(worksheet);

    // Process each row
    const students = [];
    for (const row of data) {
      const password = generatePassword();
      const hashedPassword = await bcrypt.hash(password, 10);
      const username = generateUsername(row.name);

      const student = {
        name: row.name,
        email: row.email,
        phone_number:
          row.phone_number || row.phonenumber || row["phone number"],
        adhar_no: row.adhar_no || row.adhar || row["adhar no"],
        username,
        password: hashedPassword,
        fathers_name:
          row.fathers_name || row["father's name"] || row.fathername,
        class: row.class,
        section: row.section,
        plainPassword: password, // This will not be stored in DB, just for response
      };

      students.push(student);
    }

    // Insert into database
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      for (const student of students) {
        const { plainPassword, ...dbStudent } = student;
        await connection.query("INSERT INTO students SET ?", [dbStudent]);
      }

      await connection.commit();
      res.status(200).json({
        message: "Students added successfully",
        students: students.map((s) => ({
          ...s,
          password: s.plainPassword, // Send the plain password back for display
        })),
      });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("Error processing file:", error);
    res
      .status(500)
      .json({ error: "Error processing file", details: error.message });
  }
});

// Get all students
app.get("/api/students", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM students ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (error) {
    console.error("Error fetching students:", error);
    res.status(500).json({ error: "Error fetching students" });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
