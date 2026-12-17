-- Paytm Saheli MySQL 8.0+ Schema
-- Run: mysql -u root -p < database/schema_mysql.sql

CREATE DATABASE IF NOT EXISTS paytm_saheli
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE paytm_saheli;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  mobile_number VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(160) NOT NULL UNIQUE,
  hashed_password VARCHAR(255) NOT NULL,
  preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  business_name VARCHAR(160) NOT NULL,
  business_category VARCHAR(100) NOT NULL,
  business_location VARCHAR(160) NOT NULL,
  monthly_target_income DECIMAL(12, 2) NOT NULL DEFAULT 35000.00,
  upi_consent_enabled TINYINT(1) NOT NULL DEFAULT 1,
  onboarding_completed TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(20) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  category VARCHAR(60) NOT NULL,
  description VARCHAR(255) NOT NULL,
  merchant_or_party VARCHAR(140) NULL,
  transaction_ref VARCHAR(64) NOT NULL,
  payment_method VARCHAR(40) NOT NULL DEFAULT 'UPI',
  transaction_date DATETIME NOT NULL,
  is_flagged TINYINT(1) NOT NULL DEFAULT 0,
  risk_level VARCHAR(20) NOT NULL DEFAULT 'Low',
  is_recurring_bill TINYINT(1) NOT NULL DEFAULT 0,
  bill_status VARCHAR(20) NOT NULL DEFAULT 'Paid',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tx_user_date (user_id, transaction_date),
  CONSTRAINT fk_tx_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS savings_goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(140) NOT NULL,
  target_amount DECIMAL(12, 2) NOT NULL,
  current_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  frequency VARCHAR(20) NOT NULL DEFAULT 'monthly',
  target_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  notes VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_goal_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS fraud_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  transaction_id INT NULL,
  risk_level VARCHAR(20) NOT NULL,
  reason TEXT NOT NULL,
  recommended_action TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Open',
  user_reported TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_alert_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_alert_tx FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  ticket_number VARCHAR(40) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL,
  transaction_ref VARCHAR(64) NULL,
  description TEXT NOT NULL,
  attachment_name VARCHAR(200) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Submitted',
  resolution_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_complaint_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  role VARCHAR(20) NOT NULL,
  message TEXT NOT NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'en',
  intent VARCHAR(60) NULL,
  source_type VARCHAR(30) NOT NULL DEFAULT 'rule_based',
  context_summary TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS financial_summaries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  period_type VARCHAR(20) NOT NULL,
  period_label VARCHAR(40) NOT NULL,
  total_income DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  total_expense DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  net_savings DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  top_category VARCHAR(60) NULL,
  generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_summary_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS insurance_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  category VARCHAR(60) NOT NULL,
  name VARCHAR(160) NOT NULL,
  tagline VARCHAR(255) NOT NULL,
  coverage_overview TEXT NOT NULL,
  benefits_json TEXT NOT NULL,
  exclusions_json TEXT NOT NULL,
  questions_to_ask_json TEXT NOT NULL,
  sample_premium_range VARCHAR(80) NOT NULL,
  is_sample TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(30) NOT NULL DEFAULT 'info',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  action_url VARCHAR(120) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
