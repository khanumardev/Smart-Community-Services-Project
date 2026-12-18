# Smart Community Service Website

A web-based civic reporting and administration portal designed to streamline how residents report local issues—such as garbage accumulation, water leaks, broken streetlights, and damaged roads—and how municipal authorities track, assign, and resolve them.

## Key Features

- **Citizen Portal & Issue Reporting:** Account registration/login, complaint submission with title, description, location, category, and image evidence, plus a personal complaint history view.
- **Complaint Tracking by ID:** Unique tracking IDs let citizens check real-time progress (`Pending`, `In Progress`, `Resolved`).
- **Admin Dashboard & Filtering:** Filter reports by category, status, location, and date range, inspect image evidence, and monitor open/closed case counts.
- **Department & Staff Management:** Route verified complaints to municipal departments (such as Sanitation, Electricity, Water Supply, Roads, and General Services), assign staff, and perform CRUD operations on staff records.
- **Analytics & Exports:** View category distribution and resolution-rate metrics, export complaint records to CSV, and generate printable reports.
- **Security Controls:** JWT-based authentication, password hashing, input validation, and parameterized ORM queries.

## Tech Stack

- **Backend:** Python, Flask, Flask-SQLAlchemy ORM
- **Database:** SQLite
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Tools:** Visual Studio Code, Postman, Git & GitHub

## Database Schema

Mapped via SQLAlchemy ORM across four core entities:

- `users` — Registered citizens (`id`, `full_name`, `email`, `phone`, `password_hash`, `is_active`, timestamps).
- `admins` — Administrative accounts (`id`, `email`, `full_name`, `password_hash`, `role`, `is_active`, `created_at`).
- `staff` — Municipal workers (`id`, `name`, `department`, `position`, `phone`, `email`, `is_active`, timestamps).
- `complaints` — Reported issues (`complaint_id`, `title`, `description`, `location`, `category`, `status`, `image_path`, assignment fields, `user_id`, timestamps).

## Pages & Workflows

- **Citizen Side:** Signup, Login, Dashboard, Report Issue, Track Status, My History.
- **Admin Side:** Admin Login, Authority Dashboard (Manage Complaints & analytics/CSV export), Staff Management.

## Future Enhancements

- Native mobile apps (Flutter or React Native) for more accurate GPS tagging
- Automated SMS or WhatsApp status notifications
- AI/NLP-based automatic complaint categorization and department routing

## Author

Developed by **Umar Khan**, a BS Computer Science graduate.
