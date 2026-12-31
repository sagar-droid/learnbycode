-- ShopPulse E-Commerce + Internal Ops Schema for LearnByCode (MySQL 8.4)
-- Designed specifically with realistic anomalies, relationships, and performance bottlenecks.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS activity_log;
DROP TABLE IF EXISTS support_tickets;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS archived_orders;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS promo_codes;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS departments;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  parent_id INT NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NULL,
  referral_code VARCHAR(40) NULL,
  country VARCHAR(40) NOT NULL,
  preferences JSON NULL,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  sku VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  rating DECIMAL(3, 2) NULL,
  tags JSON NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  order_code VARCHAR(40) NOT NULL,
  customer_id INT NOT NULL,
  status ENUM('pending', 'paid', 'shipped', 'refunded', 'cancelled') NOT NULL,
  total_amount DECIMAL(12, 2) NOT NULL,
  discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  created_at DATETIME NOT NULL,
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE archived_orders (
  id INT PRIMARY KEY,
  tenant_id INT NOT NULL,
  order_code VARCHAR(40) NOT NULL,
  customer_id INT NOT NULL,
  status ENUM('pending', 'paid', 'shipped', 'refunded', 'cancelled') NOT NULL,
  total_amount DECIMAL(12, 2) NOT NULL,
  discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE support_tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  subject VARCHAR(160) NOT NULL,
  priority ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
  status ENUM('open', 'resolved', 'closed') NOT NULL DEFAULT 'open',
  created_at DATETIME NOT NULL,
  CONSTRAINT fk_tickets_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE promo_codes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  description VARCHAR(120) NOT NULL,
  discount_pct DECIMAL(5, 2) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  location VARCHAR(60) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  dept_id INT NULL,
  role_title VARCHAR(80) NOT NULL,
  salary DECIMAL(10, 2) NOT NULL,
  manager_id INT NULL,
  hired_at DATE NOT NULL,
  CONSTRAINT fk_emp_dept FOREIGN KEY (dept_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_emp_manager FOREIGN KEY (manager_id) REFERENCES employees(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Intentionally NO secondary indexes on customer_id, event_type, or created_at
-- so learners can diagnose Full Table Scans (type = ALL) and fix them with CREATE INDEX!
CREATE TABLE activity_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  event_type VARCHAR(40) NOT NULL,
  status VARCHAR(20) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Seed Categories (3-level hierarchy for self-joins & recursive CTEs)
INSERT INTO categories (id, name, parent_id, slug) VALUES
  (1, 'Electronics', NULL, 'electronics'),
  (2, 'Home & Office', NULL, 'home-office'),
  (3, 'Apparel', NULL, 'apparel'),
  (4, 'Laptops', 1, 'laptops'),
  (5, 'Audio', 1, 'audio'),
  (6, 'Accessories', 1, 'accessories'),
  (7, 'Desks', 2, 'desks'),
  (8, 'Lighting', 2, 'lighting'),
  (9, 'Headphones', 5, 'headphones'),
  (10, 'Outerwear', 3, 'outerwear');

-- Seed Customers (intentional traps: NULL phone, '', NULL, literal 'NULL' referral_code, mixed email casing, multi-tenant, zero-order customer, JSON preferences)
INSERT INTO customers (id, tenant_id, full_name, email, phone, referral_code, country, preferences, created_at) VALUES
  (1,  1, 'Alice Carter',   'alice@shoppulse.io',     '+1-415-555-0101', 'FRIEND10',  'USA',     '{"tier": "pro", "newsletter": true, "currency": "USD"}',  '2025-11-02 09:15:00'),
  (2,  1, 'Marcus Vance',   'marcus@shoppulse.io',    NULL,              NULL,        'USA',     '{"tier": "free", "newsletter": false, "currency": "USD"}', '2025-11-18 14:22:00'),
  (3,  1, 'Priya Nair',     'priya@shoppulse.io',     '+44-20-5550-192', '',          'UK',      '{"tier": "pro", "newsletter": true, "currency": "GBP"}',  '2025-12-01 11:05:00'),
  (4,  1, 'Liam O''Connor', 'liam@shoppulse.io',      '+353-1-555-0144', 'NULL',      'Ireland', '{"tier": "standard", "newsletter": true, "currency": "EUR"}', '2025-12-10 16:40:00'),
  (5,  1, 'Sofia Reyes',    'sofia@shoppulse.io',     NULL,              'SAVE10',    'Spain',   '{"tier": "pro", "newsletter": false, "currency": "EUR"}', '2025-12-20 08:50:00'),
  (6,  2, 'Kenji Sato',     'kenji@tenant2.io',       '+81-3-5555-0106', NULL,        'Japan',   '{"tier": "free", "newsletter": true, "currency": "JPY"}',  '2026-01-03 03:12:00'),
  (7,  2, 'Hannah Brooks',  'ALICE@SHOPPULSE.IO',     '+1-212-555-0188', 'REF2026',   'USA',     '{"tier": "standard", "newsletter": false, "currency": "USD"}', '2026-01-07 19:30:00'),
  (8,  2, 'Diego Morales',  'diego@tenant2.io',       NULL,              '',          'Mexico',  '{"tier": "pro", "newsletter": true, "currency": "USD"}',  '2026-01-12 10:05:00'),
  (9,  1, 'Elena Popov',    'elena@shoppulse.io',     '+49-30-5550-119', NULL,        'Germany', '{"tier": "free", "newsletter": false, "currency": "EUR"}', '2026-01-19 13:45:00'),
  (10, 1, 'Noah Kim',       'noah@shoppulse.io',      '+1-650-555-0175', 'FRIEND10',  'USA',     NULL,                                                      '2026-02-04 17:10:00');

-- Seed Products (rating includes NULL for unrated vs 0.00? Keep 2 NULLs and real ratings so AVG/COUNT traps are dramatic)
INSERT INTO products (id, category_id, sku, name, price, stock, rating, tags, is_active) VALUES
  (1,  4, 'LAP-PRO-14',  'PulseBook Pro 14"',       1499.00, 18, 4.80, '["laptop", "pro", "m-series"]', 1),
  (2,  4, 'LAP-AIR-13',  'PulseBook Air 13"',        999.00, 35, 4.60, '["laptop", "lightweight"]', 1),
  (3,  9, 'AUD-NC-900',  'StudioQuiet ANC 900',      349.00, 62, 4.70, '["audio", "wireless", "anc"]', 1),
  (4,  9, 'AUD-POD-2',   'EchoBuds Mini',            149.00, 90, 4.20, '["audio", "earbuds"]', 1),
  (5,  6, 'ACC-HUB-8',   'USB-C Dock 8-Port',         89.00, 120, NULL, '["usb-c", "dock"]', 1),
  (6,  6, 'ACC-KEY-M',   'Tactile Mech Keyboard',    169.00, 44, 4.90, '["keyboard", "mechanical"]', 1),
  (7,  7, 'DSK-STD-60',  'Apex Standing Desk 60"',   649.00, 12, 4.50, '["desk", "ergonomic"]', 1),
  (8,  8, 'LGT-BAR-1',   'Monitor Light Bar',         79.00, 75, NULL, '["lighting", "desk"]', 1),
  (9,  10, 'APP-SHL-BLK','StormShell Jacket',        229.00, 27, 4.10, '["apparel", "waterproof"]', 1),
  (10, 6, 'ACC-MSE-PRO', 'Glide Wireless Mouse',      99.00, 58, NULL, '["mouse", "wireless"]', 0);

-- Seed Orders (intentional traps: Jan 31 afternoon/midnight timestamps, same-day orders for ROWS vs RANGE, numeric-looking order_code '0042', multi-tenant statuses)
INSERT INTO orders (id, tenant_id, order_code, customer_id, status, total_amount, discount_amount, created_at) VALUES
  (1,  1, 'ORD-1001', 1, 'paid',      1588.00, 50.00,  '2026-01-05 10:12:00'),
  (2,  1, 'ORD-1002', 1, 'shipped',    349.00,  0.00,  '2026-01-12 14:20:00'),
  (3,  1, 'ORD-1003', 1, 'paid',       169.00,  0.00,  '2026-01-31 15:45:00'),
  (4,  1, '0042',     2, 'pending',    999.00,  0.00,  '2026-01-18 09:05:00'),
  (5,  1, 'ORD-1005', 2, 'refunded',   149.00,  0.00,  '2026-01-22 18:30:00'),
  (6,  1, 'ORD-1006', 3, 'paid',       649.00, 64.90,  '2026-01-31 23:55:10'),
  (7,  1, 'ORD-1007', 3, 'shipped',    229.00,  0.00,  '2026-02-02 11:15:00'),
  (8,  1, 'ORD-1008', 4, 'cancelled',  349.00,  0.00,  '2026-01-25 16:40:00'),
  (9,  1, 'ORD-1009', 5, 'paid',      1499.00, 100.00, '2026-02-02 11:15:00'),
  (10, 1, 'ORD-1010', 5, 'paid',       248.00,  0.00,  '2026-02-10 08:25:00'),
  (11, 2, 'T2-2001',  6, 'pending',    499.00,  0.00,  '2026-01-15 07:00:00'),
  (12, 2, 'T2-2002',  6, 'paid',       728.00, 20.00,  '2026-01-29 19:10:00'),
  (13, 2, 'T2-2003',  7, 'pending',    169.00,  0.00,  '2026-02-01 00:00:00'),
  (14, 2, 'T2-2004',  7, 'shipped',    999.00, 50.00,  '2026-02-08 13:50:00'),
  (15, 2, 'T2-2005',  8, 'paid',       448.00,  0.00,  '2026-02-14 21:05:00'),
  (16, 1, 'VIP-0',    1, 'paid',        79.00,  0.00,  '2026-02-14 21:05:00'),
  (17, 1, 'ORD-1017', 4, 'paid',       178.00,  0.00,  '2026-02-18 12:00:00');
-- Notice: Customer 9 (Elena) and Customer 10 (Noah) have ZERO orders (LEFT JOIN trap!)
-- Notice: Orders 3 and 6 happen on 2026-01-31 AFTER 00:00:00 (BETWEEN trap!)
-- Notice: Orders 7 & 9 share exact timestamp 2026-02-02 11:15:00; Orders 15 & 16 share 2026-02-14 21:05:00 (ROWS vs RANGE trap!)

-- Archived orders (includes exact duplicate of order 1 and 2 older 2025 orders for UNION vs UNION ALL)
INSERT INTO archived_orders (id, tenant_id, order_code, customer_id, status, total_amount, discount_amount, created_at) VALUES
  (1,   1, 'ORD-1001', 1, 'paid',    1588.00, 50.00, '2026-01-05 10:12:00'),
  (901, 1, 'ARC-0901', 1, 'paid',     499.00,  0.00, '2025-11-20 12:00:00'),
  (902, 1, 'ARC-0902', 3, 'shipped',  199.00, 10.00, '2025-12-15 16:30:00');

INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
  (1,  1, 1, 1499.00), (1,  5, 1, 89.00),
  (2,  3, 1, 349.00),
  (3,  6, 1, 169.00),
  (4,  2, 1, 999.00),
  (5,  4, 1, 149.00),
  (6,  7, 1, 649.00),
  (7,  9, 1, 229.00),
  (8,  3, 1, 349.00),
  (9,  1, 1, 1499.00),
  (10, 4, 1, 149.00), (10, 10, 1, 99.00),
  (11, 3, 1, 349.00), (11, 4, 1, 150.00),
  (12, 7, 1, 649.00), (12, 8, 1, 79.00),
  (13, 6, 1, 169.00),
  (14, 2, 1, 999.00),
  (15, 3, 1, 349.00), (15, 10, 1, 99.00),
  (16, 8, 1, 79.00),
  (17, 5, 2, 89.00);

-- Seed Support Tickets (Customer 1 has 4 orders AND 3 tickets -> 4x3 = 12 fan-out rows! Customer 5 has 2 orders AND 2 tickets!)
INSERT INTO support_tickets (customer_id, subject, priority, status, created_at) VALUES
  (1, 'Invoice VAT format request', 'low',    'resolved', '2026-01-06 09:00:00'),
  (1, 'Track shipment delay',       'medium', 'closed',   '2026-01-14 11:30:00'),
  (1, 'Warranty registration',      'low',    'open',     '2026-02-01 15:20:00'),
  (2, 'Payment pending question',   'high',   'open',     '2026-01-19 10:10:00'),
  (3, 'Desk assembly guide',        'low',    'resolved', '2026-02-03 14:00:00'),
  (5, 'Bulk discount inquiry',      'medium', 'open',     '2026-02-05 09:45:00'),
  (5, 'Express shipping quote',     'high',   'open',     '2026-02-11 16:00:00'),
  (6, 'Adapter plug type',          'low',    'resolved', '2026-01-30 08:15:00'),
  (9, 'Pre-sales stock question',   'low',    'open',     '2026-01-22 12:00:00');

-- Seed Promo Codes (includes literal '100%_off' and 'SUMMER_2026' for LIKE wildcard escaping!)
INSERT INTO promo_codes (code, description, discount_pct, is_active) VALUES
  ('100%_off',    'Internal QA free checkout code', 100.00, 0),
  ('1000XOFF',    'Decoy string matching % wildcard', 10.00, 0),
  ('100A_off',    'Decoy string matching _ wildcard', 15.00, 0),
  ('SAVE10',      'Standard 10 percent discount',     10.00, 1),
  ('SUMMER_2026', 'Summer campaign launch',           20.00, 1),
  ('SUMMERX2026', 'Decoy string matching _ wildcard',  5.00, 0),
  ('FLASH50',     '24-hour flash sale',               50.00, 1);

-- Seed Departments & Employees (includes empty dept 'R&D', one employee with dept_id = NULL for NOT IN trap, and salary ties for RANK vs DENSE_RANK!)
INSERT INTO departments (id, name, location) VALUES
  (1, 'Engineering', 'San Francisco'),
  (2, 'Product',     'New York'),
  (3, 'Sales',       'London'),
  (4, 'R&D',         'Berlin');

INSERT INTO employees (id, full_name, dept_id, role_title, salary, manager_id, hired_at) VALUES
  (1, 'Maya Lin',      1, 'VP Engineering',    210000.00, NULL, '2022-03-10'),
  (2, 'David Park',    1, 'Staff Engineer',    175000.00, 1,    '2022-08-15'),
  (3, 'Zara Ahmed',    1, 'Senior Engineer',   175000.00, 1,    '2023-01-20'),
  (4, 'Omar Hassan',   1, 'Backend Engineer',  140000.00, 2,    '2024-02-01'),
  (5, 'Clara Novak',   2, 'Head of Product',   185000.00, NULL, '2022-05-11'),
  (6, 'Lucas Meyer',   2, 'Senior PM',         155000.00, 5,    '2023-06-05'),
  (7, 'Chloe Dubois',  2, 'Product Designer',  130000.00, 5,    '2024-04-12'),
  (8, 'Ethan Wright',  3, 'Sales Director',    160000.00, NULL, '2023-02-14'),
  (9, 'Sora Tanaka',   3, 'Account Executive', 120000.00, 8,    '2024-07-01'),
  (10,'Aria Patel',    3, 'Account Executive', 120000.00, 8,    '2024-09-10'),
  (11,'Sam Rivera', NULL, 'Floating Contractor', 95000.00, 1,   '2025-11-01');
