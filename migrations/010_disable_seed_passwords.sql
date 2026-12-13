-- Staff passwords come from ADMIN_PASSWORD / SENIOR_PASSWORD / TECH_PASSWORD.
-- Clear seeded hashes so they cannot be used to sign in.
UPDATE users
SET password_sha256 = 'env-only'
WHERE username IN ('bmefyp', 'tech', 'senior');
