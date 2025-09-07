
DROP INDEX idx_user_verifications_type;
DROP INDEX idx_user_verifications_user_id;
DROP TABLE user_verifications;

ALTER TABLE user_profiles DROP COLUMN onboarding_completed;
ALTER TABLE user_profiles DROP COLUMN phone_number;
ALTER TABLE user_profiles DROP COLUMN verification_status;
ALTER TABLE user_profiles DROP COLUMN is_verified;
ALTER TABLE user_profiles DROP COLUMN real_name;
