# V&J Student Accommodation — V2
Student-first, static HTML/CSS/JS site. Each public page is a directory containing index.html; links use relative paths for project-site hosting. Root redirects to home/. Original approved V&J logo and student campaign imagery are reused (illustrative campaign, not photographs of actual residence facilities).
## Local preview
Run python -m http.server 8080 at the repository root and visit http://localhost:8080/home/.
## Admissions status
The multi-step frontend, email OTP flow, student status view and staff status-review interface are implemented. They are deliberately disabled until a dedicated Supabase project is configured. No live applicant data is stored, no submission success is simulated, and no secrets belong in the browser.
## Deployment checklist
1. Create a dedicated V&J Supabase project in the approved organisation and region. Review schema.sql, apply it and test RLS using distinct applicant and staff accounts. Confirm API grants, run security advisors, configure email OTP with {{ .Token }}, rate limits, CAPTCHA and SMTP, and assign staff app_metadata.vj_role=admin through the trusted Auth Admin API. Require staff MFA before launch (the current interface does not implement MFA).
2. Approve the final POPIA notice (information officer contact, retention, processors, transfers and data subject rights), terms, applicant eligibility/age handling and actual business contact channels. Configure the publishable key and project URL in assets/js/config.js. Never use a secret or service-role key.
3. Confirm room photos, actual address, rental rates, amenities, transport, accreditation and funding arrangements. Replace informational copy with verified specifics. Do not infer actual property facts from campaign imagery.
4. Add the confirmed business WhatsApp number in international format (27...), phone and email to config.js. Floating support control currently reports unavailable. It never submits applications.
5. Complete end-to-end tests, anti-abuse measures, staff MFA and privacy review before setting launchEnabled=true. Document upload, room inventory/bed allocation, application email confirmations and exports are later backend modules; not currently implemented. Do not collect IDs or financial documents in this static frontend.
6. Keep this repo private during development. When approved for publication, configure hosting, canonical domain, sitemap and robots directives. Current noindex and robots settings are intentional. GitHub Pages private-repo eligibility depends on plan.
