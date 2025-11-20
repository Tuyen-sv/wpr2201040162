const express = require('express');
const cookieParser = require('cookie-parser');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const app = express();

app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.set('view engine', 'ejs');
app.use('/uploaded-files', express.static('uploaded-files'));


const connection = mysql.createConnection({
  host: 'localhost',
  port: 3306,
  database: 'wpr2201040162',
  user: 'wpr',
  password: 'fit2024'
});
const checkAuth = (req, res, next) => {
  if (req.cookies.userId) {
    next();
  } else {
    res.status(403).render('access-denied');  }
};
//Sign-in
app.get('/', (req, res) => {
  if (req.cookies.userId) {
      return res.redirect('/inbox');
  }
  res.render('signin', { errorMessage: null });
});

app.post('/signin', (req, res) => {
  const { email, password } = req.body;

  connection.query(
      'SELECT * FROM users WHERE email = ? AND password = ?',
      [email, password],
      (err, result) => {
          if (err) {
              console.error(err);
              return res.status(500).send('Internal server error');
          }

          if (result.length === 0) {
              return res.render('signin', { errorMessage: 'Invalid login credentials' });
          }

          const user = result[0];
          res.cookie('userId', user.id, { maxAge: 3600000 });
          res.redirect('/inbox');
      }
  );
});
// Sign-up
app.get('/signup', (req, res) => {
  res.render('signup', { errorMessage: '' });
});

app.post('/signup', async (req, res) => {
  const { fullName, email, password, Password2 } = req.body;

  // Validate input fields
  if (!fullName || !email || !password || !Password2) {
    return res.render('signup', { errorMessage: 'Please fill in all fields.' });
  }

  if (password.length < 6) {
    return res.render('signup', { errorMessage: 'Password must be at least 6 characters long.' });
  }

  if (password !== Password2) {
    return res.render('signup', { errorMessage: 'Passwords do not match.' });
  }

  try {
    const [result] = await connection.promise().query('SELECT * FROM users WHERE email = ?', [email]);

    if (result.length > 0) {
      return res.render('signup', { errorMessage: 'Email is already registered.' });
    }

    const insertQuery = 'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)';
    await connection.promise().query(insertQuery, [fullName, email, password]);

    res.render('signin', { welcomeMessage: 'Account created successfully! Please sign in.' });
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).send('Internal server error');
  }
});

// Inbox
app.get('/inbox', checkAuth, (req, res) => {
  const userId = req.cookies.userId;
  const currentPage = parseInt(req.query.page, 10) || 1;
  const emailsPerPage = 5;
  const offset = (currentPage - 1) * emailsPerPage;

  const getUserFullName = 'SELECT full_name FROM users WHERE id = ?';
  connection.query(getUserFullName, [userId], (err, userResult) => {
    if (err) {
      console.error('Error with database:', err);
      return res.status(500).send('Internal server error');
    }

    const userFullName = userResult[0].full_name;

    const countEmails = `
      SELECT COUNT(*) as total 
      FROM emails e
      WHERE e.recipient_id = ?
      AND NOT EXISTS (
        SELECT 1 FROM deleted_emails d
        WHERE d.email_id = e.id
        AND d.user_id = ?
      )
    `;

    connection.query(countEmails, [userId, userId], (err, countResult) => {
      if (err) {
        console.error('Error with database:', err);
        return res.status(500).send('Internal server error');
      }

      const totalEmails = countResult[0].total;
      const totalPages = Math.ceil(totalEmails / emailsPerPage);

      const fetchEmails = `
        SELECT e.*, u.full_name as sender_name
        FROM emails e
        JOIN users u ON e.sender_id = u.id
        WHERE e.recipient_id = ?
        AND NOT EXISTS (
          SELECT 1 FROM deleted_emails d
          WHERE d.email_id = e.id
          AND d.user_id = ?
        )
        ORDER BY e.sent_at DESC
        LIMIT ? OFFSET ?
      `;

      connection.query(fetchEmails, [userId, userId, emailsPerPage, offset], (err, emails) => {
        if (err) {
          console.error('Error with database:', err);
          return res.status(500).send('Internal server error');
        }

        emails.forEach(email => {
          if (!email.subject || email.subject.trim() === '') {
            email.subject = 'No Subject';
          }
        });

        res.render('inbox', {
          userFullName,
          emails,
          currentPage,
          totalPages,
          hasPrevPage: currentPage > 1,
          hasNextPage: currentPage < totalPages
        });
      });
    });
  });
});

//email deletion
app.post('/delete-emails', checkAuth, (req, res) => {
  const emailIds = req.body.emailIds;
  const userId = req.cookies.userId;

  const idsArray = Array.isArray(emailIds) ? emailIds : [emailIds];

  if (idsArray.length === 0) {
    return res.redirect('/outbox');
  }

  const query = 'INSERT INTO deleted_emails (email_id, user_id) VALUES ?';
  const values = idsArray.map(emailId => [emailId, userId]);

  connection.query(query, [values], (err) => {
    if (err) {
      console.error('Database error occurred:', err);
      return res.status(500).send('Error occurred while deleting emails');
    }
    res.redirect('/outbox');
  });
});

// Outbox
app.get('/outbox', checkAuth, (req, res) => {
  const userId = req.cookies.userId;
  const currentPage = parseInt(req.query.page, 10) || 1;
  const emailsPerPage = 5;
  const offset = (currentPage - 1) * emailsPerPage;

  const getUserFullName = 'SELECT full_name FROM users WHERE id = ?';
  connection.query(getUserFullName, [userId], (err, userResult) => {
    if (err) {
      console.error('Error with database:', err);
      return res.status(500).send('Internal server error');
    }

    const userFullName = userResult[0].full_name;

    const countEmails = `
      SELECT COUNT(*) as total 
      FROM emails e
      WHERE e.sender_id = ?
      AND NOT EXISTS (
        SELECT 1 FROM deleted_emails d
        WHERE d.email_id = e.id
        AND d.user_id = ?
      )
    `;

    connection.query(countEmails, [userId, userId], (err, countResult) => {
      if (err) {
        console.error('Error with database:', err);
        return res.status(500).send('Internal server error');
      }

      const totalEmails = countResult[0].total;
      const totalPages = Math.ceil(totalEmails / emailsPerPage);

      const fetchEmails = `
        SELECT e.*, u.full_name as recipient_name 
        FROM emails e
        JOIN users u ON e.recipient_id = u.id
        WHERE e.sender_id = ?
        AND NOT EXISTS (
          SELECT 1 FROM deleted_emails d
          WHERE d.email_id = e.id
          AND d.user_id = ?
        )
        ORDER BY e.sent_at DESC 
        LIMIT ? OFFSET ?
      `;

      connection.query(fetchEmails, [userId, userId, emailsPerPage, offset], (err, emails) => {
        if (err) {
          console.error('Error with database:', err);
          return res.status(500).send('Internal server error');
        }

        emails.forEach(email => {
          if (!email.subject || email.subject.trim() === '') {
            email.subject = 'No Subject';
          }
        });

        res.render('outbox', {
          userFullName,
          emails,
          currentPage,
          totalPages,
          hasPrevPage: currentPage > 1,
          hasNextPage: currentPage < totalPages
        });
      });
    });
  });
});
// Compose
// Import multer for handling file uploads
const multer = require('multer');

const storage = multer.diskStorage({
  destination: function(req, file, callback) {
    callback(null, 'uploaded-files/');
  },
  filename: function(req, file, callback) {
    const timestamp = Date.now();
    const randomNum = Math.round(Math.random() * 1E9);
    const uniqueName = `${timestamp}-${randomNum}-${file.originalname}`;
    callback(null, uniqueName);
  }
});

const upload = multer({ storage });
app.get('/compose', checkAuth, async (req, res) => {
  const userId = req.cookies.userId;

  const getRecipientsQuery = 'SELECT id, full_name FROM users WHERE id <> ?';
  const getUserFullNameQuery = 'SELECT full_name FROM users WHERE id = ?';

  try {
    const [recipients] = await connection.promise().query(getRecipientsQuery, [userId]);
    const [userResult] = await connection.promise().query(getUserFullNameQuery, [userId]);

    const userFullName = userResult[0].full_name;
    res.render('compose', { userFullName, recipients });
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).send('Internal server error');
  }
});

app.post('/compose', checkAuth, upload.single('attachment'), async (req, res) => {
  const { recipientId, subject, body } = req.body;
  const senderId = req.cookies.userId;

  if (!recipientId) {
    return res.status(400).json({ error: 'Recipient must be selected.' });
  }

  const attachmentPath = req.file ? req.file.path : null;

  const insertEmailQuery = `
    INSERT INTO emails (sender_id, recipient_id, subject, body, attachment_path) 
    VALUES (?, ?, ?, ?, ?)
  `;

  try {
    await connection.promise().query(insertEmailQuery, [senderId, recipientId, subject, body, attachmentPath]);
    res.redirect('/compose?success=true');
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).send('Internal server error');
  }
});


// Email Detail
app.get('/email-detail/:id', checkAuth, async (req, res) => {
  const userId = req.cookies.userId;
  const emailId = req.params.id;

  try {
    const [emailResult] = await connection.promise().query(`
      SELECT e.*, u.full_name as sender_name, r.full_name as recipient_name
      FROM emails e
      JOIN users u ON e.sender_id = u.id
      JOIN users r ON e.recipient_id = r.id
      WHERE e.id = ? AND (e.sender_id = ? OR e.recipient_id = ?)
    `, [emailId, userId, userId]);

    const email = emailResult[0];

    if (!email) {
      return res.status(404).send('Email not found');
    }

    const [userResult] = await connection.promise().query(
      'SELECT full_name FROM users WHERE id = ?', [userId]
    );

    const userFullName = userResult[0].full_name;

    res.render('email-detail', { userFullName, email });
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal server error');
  }
});

app.get('/access-denied', (req, res) => {
  res.status(403).render('access-denied');
});
//Sign out
app.get('/signout', (req, res) => {
  res.clearCookie('userId', { path: '/' });
  res.clearCookie('loggedIn', { path: '/' });
  res.redirect('/');
});


app.listen(8000, () => {
  console.log('Server started on port 8000');
});