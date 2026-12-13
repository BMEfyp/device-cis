-- Drop any previously seeded demo login rows (known password hashes).
DELETE FROM users WHERE username IN ('bmefyp', 'tech', 'senior');
