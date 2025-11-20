const mysql = require('mysql2/promise');

async function setupDatabase() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'wpr',
    password: 'fit2024'
  });

  try {
    await connection.query('CREATE DATABASE IF NOT EXISTS wpr2201040162');
    console.log('Database has been created!');

    await connection.query('USE wpr2201040162');
    console.log('Using the database!');

    const createUserTable = `
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL
      );
    `;
    await connection.query(createUserTable);
    console.log('Users table has been created!');

    const createEmailTable = `
      CREATE TABLE IF NOT EXISTS emails (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sender_id INT,
        recipient_id INT,
        subject VARCHAR(255),
        body TEXT,
        attachment_path VARCHAR(512),
        sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sender_id) REFERENCES users(id),
        FOREIGN KEY (recipient_id) REFERENCES users(id)
      );
    `;
    await connection.query(createEmailTable);
    console.log('Emails table has been created successfully!');

    const createDeletedEmailsTable = `
      CREATE TABLE IF NOT EXISTS deleted_emails (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email_id INT,
        user_id INT,
        FOREIGN KEY (email_id) REFERENCES emails(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      );
    `;
    await connection.query(createDeletedEmailsTable);
    console.log('Deleted emails table has been created successfully!');

    const insertUsersData = `
      INSERT INTO users (full_name, email, password) VALUES
      ('Nguyen Van A', 'a@a.com', '123'),
      ('Nguyen Van B', 'b@b.com', '123'),
      ('Nguyen Van C', 'c@c.com', '123');
    `;
    await connection.query(insertUsersData);
    console.log('Users data has been inserted successfully!');

    const insertEmailsData = `
      INSERT INTO emails (sender_id, recipient_id, subject, body) VALUES
      (1, 2, 'Test', 'This is test'),
      (2, 1, 'Test1', 'This is a test'),
      (1, 2, 'Test2', 'This is a test'),
      (2, 1, 'Test3', 'This is a test'),
      (1, 2, 'Test4', 'This is a test'),
      (2, 1, 'Test5', 'This is a test'),
      (1, 2, 'Test6', 'This is a test'),
      (2, 1, 'Test8', 'This is a test'),
      (1, 2, 'Test9', 'This is a test'),
      (2, 1, 'Test10', 'This is a test'),
      (1, 2, 'Test11', 'This is a test'),
      (2, 1, 'Test12', 'This is a test');
    `;
    await connection.query(insertEmailsData);
    console.log('Emails data has been inserted successfully!');
  } catch (err) {
    console.error('Error setting up the database:', err);
  } finally {
    await connection.end();
  }
}

setupDatabase();