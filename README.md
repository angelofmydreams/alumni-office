# Alumni Affairs system
Run with VS Code Live Server (open index.html). Needs internet.

- Database, log in and file storage: Supabase (settings in src/data/supabase-config.js).
- Staff accounts: create under Supabase > Authentication, then add a row in the `profiles` table (role, full_name, delivery_unit).
- Already in the database: log in, alumni registration, approval, address, proof of graduation, employability reports.
- Coordinator accounts are created by the Head (Edge Function `coordinator-accounts`).
- Engagement submissions and documents are in `office_records` and the `documents` bucket.
- Survey, employment history and activity logs are in the database.
- Email notices: Edge Function `notify-alumni` (approvals) and `notify-announcement` (new announcements); secrets GMAIL_USER, GMAIL_APP_PASSWORD.
- Forgot password needs custom SMTP and `{{ .Token }}` in the Reset Password email template.
