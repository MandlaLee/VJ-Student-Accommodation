# V&J Student Accommodation — Waldorf preview
Student-first, static HTML/CSS/JS site. Each public page is a directory containing index.html; links use relative paths for project-site hosting. Root redirects to home/. Original approved V&J logo and student campaign imagery are reused (illustrative campaign, not photographs of actual residence facilities).
## Local preview
Run python -m http.server 8080 at the repository root and visit http://localhost:8080/home/.
## Static preview
Start at /home/. Rooms, student life, location, residence guide, contact and viewing requests work without a database. Illustrations are original AI concepts, not property photographs. The G1 listing is a third-party reference only. Verify current room terms, accreditation, security and residence rules before launch. Edit assets/js/config.js for per-student figures, supporting evidence and contact settings. Keep static fallback links and address copy in sync.
 
WhatsApp and mailto links open drafts. Students must send them and await a reply. Test with fictional details. The application preview displays a local example code, never sends email or application data and keeps only a PREVIEW reference in tab session storage. Staff access stays off.
 
## Later integration
Use a dedicated Supabase project. Review supabase/schema.sql, grants, row isolation, staff roles and MFA, email OTP templates, rate limits, CAPTCHA, privacy notice, retention and eligibility before enabling. Test cross-account access, submission, duplicate handling, status review and logout. Supply the public URL and publishable key only, then set launchEnabled. Never expose service keys. Keep noindex until release approval.
