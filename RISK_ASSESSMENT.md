Render URL link: https://employee-management-system-7u2c.onrender.com


# Qualitative Risk Assessment Plan: Employee Management System

**Method:** 5×5 Likelihood × Impact matrix
**Scope:** React + Vite frontend, Supabase (Auth, Postgres, REST API), Render static hosting
**Scoring basis:** Residual risk, meaning the risk that remains with the controls currently implemented.

## 1. Context & Asset Identification

| ID | Asset | Description | Sensitivity |
|----|-------|-------------|-------------|
| A1 | `ems-employees` table | Employee records: `f_name`, `m_name`, `l_name`, `ext_name`, `email`, `phone` | `email` and `phone` are SPI (personal information). Names are low sensitivity |
| A2 | `ems-users` table | App users: `full_name`, `email`, `is_admin` | High: `is_admin` controls all authorization decisions |
| A3 | Login / authentication flow | Supabase Auth (email + password), browser session, route guards | High |
| A4 | Supabase REST API | PostgREST endpoint, public anon key, RLS policies and role grants | High: it is the real enforcement point |
| A5 | Secrets and configuration | `.env` (Supabase URL and key, `VITE_PHONE_ENCRYPTION_KEY`) | High |
| A6 | Frontend app and hosting | React bundle, GitHub repository, Render static site, npm dependencies | Medium |

**Custom columns:** none were added to `ems-employees`.

### Controls currently implemented
- Supabase Auth login/logout with protected routes.
- Admin-only Users page (route guard and hidden nav link).
- `email` and `phone` hidden for non-admins; non-admins do not request those columns from the API.
- `phone` encrypted with AES-GCM before every insert and update; legacy plain-text rows are migrated to encrypted values.
- Form validation: required fields, formats, length limits, trimming, lowercased emails.
- `.env` excluded from Git; only the public anon/publishable key is used in the frontend.

## 2. Threat & Vulnerability Analysis, and 3. 5×5 Risk Scoring

**Scales:** Likelihood 1 = Rare, 2 = Unlikely, 3 = Possible, 4 = Likely, 5 = Almost certain. Impact 1 = Negligible, 2 = Minor, 3 = Moderate, 4 = Major, 5 = Catastrophic.
**Thresholds:** Low 1–4, Medium 5–9, High 10–15, Critical 16–25.

| ID | Asset & Threat Scenario | Likelihood (1–5) | Impact (1–5) | Score (L × I) | Rating & Action | Justification / Rationale |
|----|-------------------------|------------------|--------------|---------------|-----------------|---------------------------|
| R1 | A4/A1: Anyone with the public anon key calls the REST API directly. The RLS policies and grants allow `anon` to select, insert, update and delete all rows, even without logging in. | 4 (Likely) | 5 (Catastrophic) | 20 | Critical: Fix immediately (within 7 days) | The key ships in the browser bundle and is easy to find. The open policies expose every employee email, allow tampering and mass deletion, and make the UI role checks irrelevant. Likelihood is Likely because it needs only basic tooling, with no exploit. |
| R2 | A2: Privilege escalation. A non-admin updates their own `is_admin` to true through the API, because `ems-users` allows public updates. | 4 (Likely) | 5 (Catastrophic) | 20 | Critical: Fix immediately (within 7 days) | The admin role is read from `ems-users`, and that table is writable by any caller. One request gives full admin access, including all SPI. The impact is the highest possible, since it defeats the whole access model. |
| R3 | A5/A1: The phone encryption key is a `VITE_` variable, so it is bundled into the frontend. An attacker extracts it and decrypts `phone` values from a data dump. | 4 (Likely) | 4 (Major) | 16 | Critical: Fix within 14 days (move encryption server-side) | Anything in a Vite bundle is public. Encryption currently protects against casual database viewing, but not against someone who has both the bundle and the data. Phone numbers are SPI, so the exposure is a privacy breach. |
| R4 | A1: A non-admin reads `email` through direct API calls, because hiding the column is only done in the UI. | 4 (Likely) | 3 (Moderate) | 12 | High: Fix within 30 days | The UI restriction is real for normal use, but a direct request still returns `email`. Impact is Moderate because `email` is lower sensitivity than `phone`, and `phone` is also encrypted. |
| R5 | A3: Brute-force or credential-stuffing attack on the login form, with no lockout or CAPTCHA. | 3 (Possible) | 4 (Major) | 12 | High: Fix within 30 days | Supabase applies built-in auth rate limits, which lowers likelihood. A compromised admin account has Major impact because it exposes all employee data. |
| R6 | A4: No API rate limiting, allowing scraping, enumeration or request flooding that exhausts free-tier quotas. | 3 (Possible) | 3 (Moderate) | 9 | Medium: Plan and fix within 90 days | Public keys make automated abuse easy. The impact is mostly availability and quota exhaustion, and the data is small. |
| R7 | A1/A2: No audit log and no tested backups, so tampering or deletion goes unnoticed and cannot be recovered. | 3 (Possible) | 3 (Moderate) | 9 | Medium: Plan and fix within 90 days | This amplifies R1, since changes are untraceable. Recovery depends on the free-tier backup options. |
| R8 | A6: A vulnerable or malicious npm dependency (supply chain). | 3 (Possible) | 3 (Moderate) | 9 | Medium: Plan and fix within 90 days | A typical React/Vite project has hundreds of transitive packages. Mitigation is routine: `npm audit`, lockfile pinning, and reviewing updates. |
| R9 | A1: Plain-text `phone` stored in the database is exposed to anyone who reads the table. | 2 (Unlikely) | 4 (Major) | 8 | Medium: Monitor (was High, 12, before encryption) | AES-GCM encryption is now applied on insert and update, and legacy rows are migrated. Likelihood dropped because a raw read no longer reveals numbers. Residual risk is tied to R3. |
| R10 | A1: Unvalidated or malformed input saved through direct API calls, which bypass the browser-only validation (a test row with `email = abc` and `phone = 123` was created this way). | 4 (Likely) | 2 (Minor) | 8 | Medium: Fix within 90 days (add DB constraints) | The form validates properly, but the database accepts anything. SQL injection is unlikely because PostgREST uses parameterized queries, so the main impact is poor data integrity. |
| R11 | A3: Session token theft via XSS. Supabase stores the session in browser storage. | 2 (Unlikely) | 4 (Major) | 8 | Medium: Fix within 90 days | React escapes output by default and there is no raw HTML rendering, which keeps likelihood low. A stolen admin token would have Major impact. |
| R12 | A5: Secrets leak, such as `.env` committed to GitHub or the encryption key shared. | 2 (Unlikely) | 4 (Major) | 8 | Medium: Fix within 90 days | `.env` is in `.gitignore` and was confirmed absent from the commits. The risk remains through human error and the Render environment settings. |
| R13 | A5/A1: Loss or rotation of the encryption key makes all stored phone numbers unrecoverable. | 2 (Unlikely) | 3 (Moderate) | 6 | Medium: Fix within 90 days | The key is stored only in `.env` and Render. A backup in a password manager and a key-rotation procedure remove the risk. |

## 4. Justification & Defense

**Why this plan.** The system stores personal data (`email`, `phone`) and has an authorization model (`is_admin`). The plan inventories each asset, pairs it with a realistic threat, and ranks threats so effort goes to the biggest risks first.

**Why these ratings.**
- **R1 and R2 are Critical** because both are trivial to exploit with only the public key and both defeat every other control. The UI role checks, hidden columns and route guards only work if the database enforces the same rules. Impact is 5 because one request can expose or destroy all data, or grant full admin rights.
- **R3 is Critical** because the encryption key is delivered to every visitor's browser. The implemented encryption is real and useful, but its strength is limited by where the key lives.
- **R4 and R5 are High.** Both have a plausible attack path, but each needs more effort or yields less than R1 and R2.
- **R6 to R13 are Medium** because likelihood or impact is lower, or because existing controls (React output escaping, Supabase auth limits, `.gitignore`, AES-GCM) already reduce the risk.

**Why controls were chosen.** The assignment's tasks (auth, role-based UI, phone encryption, validation) were implemented first as defense in depth at the application layer. This assessment is honest that application-layer controls alone are not enough, and that the remaining Critical risks require database-level enforcement.

**Prioritized next steps.**
1. Replace the open RLS policies: require `authenticated` for all access, and allow writes to `ems-users` only for admins (R1, R2).
2. Serve `email` and `phone` to admins only at the database level, using a secure view or column privileges (R4).
3. Move phone encryption server-side with a Supabase Edge Function or `pgcrypto` and a server-held key (R3, R13).
4. Add CAPTCHA/lockout and API rate limiting (R5, R6).
5. Add database `CHECK` constraints that mirror the form validation (R10).
6. Add an audit log and scheduled backups (R7), and run `npm audit` regularly (R8).

**Limitations.** Likelihood and impact are qualitative judgments, not measured values. Scores should be reviewed when the system changes, such as new columns, new roles or a production launch.
