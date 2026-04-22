-- ============================================================
--  Super Crunch - Database Schema
--  Run this file once to set up the entire database.
--  Command: mysql -u root -p < database/schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS supercrunch;
USE supercrunch;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS auth_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    session_id VARCHAR(100) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS menu (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(8,2) NOT NULL,
    category VARCHAR(80) NOT NULL,
    image_url VARCHAR(255),
    is_available TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cart (
    id INT AUTO_INCREMENT PRIMARY KEY,
    session_id VARCHAR(100) NOT NULL,
    user_id INT NULL,
    menu_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (menu_id) REFERENCES menu(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    session_id VARCHAR(100) NOT NULL,
    user_id INT NULL,
    customer_name VARCHAR(100) NOT NULL,
    customer_email VARCHAR(150),
    customer_phone VARCHAR(20),
    delivery_address TEXT NOT NULL,
    subtotal DECIMAL(8,2) NOT NULL,
    discount_amount DECIMAL(8,2) DEFAULT 0.00,
    total_amount DECIMAL(8,2) NOT NULL,
    status ENUM('pending','confirmed','preparing','out_for_delivery','delivered','cancelled')
        DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    menu_id INT NOT NULL,
    item_name VARCHAR(150) NOT NULL,
    item_price DECIMAL(8,2) NOT NULL,
    quantity INT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_id) REFERENCES menu(id)
);

INSERT INTO menu (name, description, price, category, image_url) VALUES
('Classic Smash Burger', 'Juicy double patty with cheese, lettuce and special sauce', 249.00, 'Burgers', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400'),
('Spicy Chicken Burger', 'Crispy fried chicken with jalapenos and chipotle mayo', 229.00, 'Burgers', 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=400'),
('Veggie Burger', 'Wholesome plant-based patty with fresh veggies', 199.00, 'Burgers', 'https://images.unsplash.com/photo-1520072959219-c595dc870360?w=400'),
('Margherita Pizza', 'Classic tomato sauce, fresh mozzarella and basil', 299.00, 'Pizza', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400'),
('Pepperoni Pizza', 'Loaded with premium pepperoni and three-cheese blend', 349.00, 'Pizza', 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400'),
('BBQ Chicken Pizza', 'Smoky BBQ sauce, grilled chicken and red onions', 329.00, 'Pizza', 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400'),
('Spicy Ramen Bowl', 'Rich pork broth, soft-boiled egg and bamboo shoots', 259.00, 'Noodles', 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=400'),
('Pad Thai Noodles', 'Stir-fried rice noodles with peanuts and lime', 239.00, 'Noodles', 'https://images.unsplash.com/photo-1559314809-0d155014e29e?w=400'),
('Chicken Fried Rice', 'Wok-tossed rice with egg, veggies and soy glaze', 219.00, 'Noodles', 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400'),
('Loaded Nachos', 'Tortilla chips with cheese, salsa and sour cream', 179.00, 'Snacks', 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'),
('Chicken Wings (6 pcs)', 'Crispy buffalo wings with ranch dipping sauce', 249.00, 'Snacks', 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400'),
('Mozzarella Sticks', 'Golden fried cheese sticks with marinara sauce', 149.00, 'Snacks', 'https://images.unsplash.com/photo-1548340748-6af6f5e0d0b1?w=400'),
('Chocolate Lava Cake', 'Warm chocolate cake with a gooey molten centre', 149.00, 'Desserts', 'https://images.unsplash.com/photo-1617305855058-336d24456869?w=400'),
('Vanilla Ice Cream', 'Three scoops of creamy vanilla with waffle cone', 99.00, 'Desserts', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400'),
('Mango Lassi', 'Thick chilled mango yoghurt drink', 89.00, 'Drinks', 'https://images.unsplash.com/photo-1553361371-9b22f78e8b1d?w=400'),
('Cold Coffee', 'Rich espresso blended with milk and ice cream', 99.00, 'Drinks', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400');
