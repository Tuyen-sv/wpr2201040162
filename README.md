# WPR Email Application

A Node.js web application built with Express.js that provides an email-like system, allowing users to sign up, sign in, send and receive emails, manage inbox and outbox, and attach files to messages.

## Features

- **User Authentication**: Sign up and sign in functionality with session management using cookies.
- **Inbox and Outbox**: View received and sent emails with pagination.
- **Compose Emails**: Send emails to other users with optional file attachments.
- **Email Details**: View full email content, including sender, recipient, subject, body, and attachments.
- **File Uploads**: Support for attaching files to emails using Multer.
- **Email Deletion**: Soft delete emails from inbox or outbox.
- **Responsive UI**: Uses EJS templating for dynamic views.

## Technologies Used

- **Backend**: Node.js, Express.js
- **Database**: MySQL (via mysql2)
- **Templating**: EJS
- **File Handling**: Multer, express-fileupload
- **Other**: cookie-parser, dotenv, mime-types

## Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd wpr
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Set up the database:
   - Ensure MySQL is running on localhost:3306.
   - Create a database named `wpr2201040162`.
   - Run the database setup script (if available, e.g., `node dbsetup.js`).

4. Configure environment variables (if using .env):
   - Create a `.env` file with necessary variables (e.g., database credentials).

5. Start the server:
   ```
   npm start
   ```

The application will run on `http://localhost:8000`.

## Usage

- Access the app at `http://localhost:8000`.
- Sign up for a new account or sign in with existing credentials.
- Navigate to Inbox to view received emails.
- Use Compose to send new emails.
- Check Outbox for sent emails.
- View email details by clicking on an email.

## Project Structure

- `index.js`: Main application file with routes and server setup.
- `dbsetup.js`: Database initialization script.
- `views/`: EJS templates for UI.
- `uploaded-files/`: Directory for file attachments.
- `package.json`: Project dependencies and scripts.

## License

ISC
