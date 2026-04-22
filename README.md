# 🍔 Super Crunch – Online Food Delivery Platform

A beginner-friendly, full-stack food delivery web application built with
**HTML / CSS / JS** (frontend) and **Node.js + Express + MySQL** (backend).

---

## 📁 Project Structure

```
supercrunch/
├── database/
│   └── schema.sql          ← Run once to create tables & seed menu items
├── backend/
│   ├── package.json        ← Node dependencies
│   └── server.js           ← Express server + all API routes
└── frontend/
    ├── index.html          ← Single-page app shell
    ├── css/
    │   └── style.css       ← All styles (responsive)
    └── js/
        └── app.js          ← All frontend logic
```

---

## ✅ Prerequisites

Install these before you begin:

| Tool | Download |
|------|----------|
| Node.js (v18+) | https://nodejs.org |
| MySQL (v8+) | https://dev.mysql.com/downloads/ |
| A terminal / command prompt | Built into your OS |

Check your versions:
```bash
node -v        # should print v18.x or higher
mysql --version
```

---

## 🚀 Step-by-Step Setup

### Step 1 – Set up the MySQL database

Open a terminal and log in to MySQL:
```bash
mysql -u root -p
# Enter your MySQL root password when prompted
```

Run the schema file to create the database, tables and seed data:
```bash
mysql -u root -p < database/schema.sql
```

Or paste the contents of `database/schema.sql` directly into the MySQL prompt.

To confirm everything worked:
```sql
USE supercrunch;
SHOW TABLES;
SELECT name, price FROM menu LIMIT 5;
```

You should see 5 tables: `users`, `menu`, `cart`, `orders`, `order_items`.

---

### Step 2 – Configure the database connection

Open `backend/server.js` and find the database pool section (around line 28):

```js
const db = mysql.createPool({
    host:     'localhost',
    user:     'root',       // ← change if your MySQL user is different
    password: '',           // ← add your MySQL password here
    database: 'supercrunch',
});
```

Update `user` and `password` to match your MySQL credentials.

---

### Step 3 – Install Node.js dependencies

```bash
cd backend
npm install
```

This installs: `express`, `mysql2`, `cors`, `express-session`, `uuid`.

---

### Step 4 – Start the backend server

```bash
# From the backend/ folder:
node server.js

# Or with auto-restart on file changes (recommended during development):
npm run dev
```

You should see:
```
🍔  Super Crunch server running at http://localhost:3000
```

---

### Step 5 – Open the website

The backend also serves the frontend, so just open your browser and go to:

```
http://localhost:3000
```

That's it! 🎉 You should see the Super Crunch homepage.

---

## 🌐 API Endpoints Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/menu` | Get all menu items |
| GET | `/api/menu?category=Burgers` | Filter by category |
| GET | `/api/menu/categories` | Get category list |
| GET | `/api/cart` | Get current session's cart |
| POST | `/api/cart` | Add item to cart `{ menu_id }` |
| PUT | `/api/cart/:id` | Update quantity `{ quantity }` |
| DELETE | `/api/cart/:id` | Remove single item |
| DELETE | `/api/cart` | Clear entire cart |
| POST | `/api/orders` | Place an order |
| GET | `/api/orders` | Get order history (this session) |
| GET | `/api/orders/:id` | Get single order with line items |

---

## 💡 Key Features Explained

### 5% Discount Logic
The discount is applied **automatically** on both the frontend (display) and
backend (order storage) when `subtotal > ₹150`.

```js
// backend/server.js  ~line 180
const discountAmount = subtotal > 150 ? parseFloat((subtotal * 0.05).toFixed(2)) : 0;
const totalAmount    = parseFloat((subtotal - discountAmount).toFixed(2));
```

### Session-based Cart
No login required. Each browser gets a unique `session_id` (UUID) stored in
an Express session cookie, which ties all cart and order data together.

### Responsive Design
The layout uses CSS Grid with `auto-fill` / `minmax` columns — it adapts
from a 4-column desktop grid down to a 2-column mobile grid automatically.

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| `ECONNREFUSED` on startup | MySQL isn't running. Start it with `sudo service mysql start` (Linux) or via MAMP/XAMPP |
| `ER_ACCESS_DENIED_ERROR` | Wrong MySQL user/password in `server.js` |
| `ER_NO_SUCH_TABLE` | Schema not imported yet — run Step 1 again |
| Port 3000 already in use | Change `const PORT = 3000` in `server.js` to `3001` and update `API_BASE` in `app.js` |
| Images not loading | Normal — Unsplash URLs need internet. Works fine offline except images show placeholders |

---

## 🏗️ Extending the Project

Some ideas for next steps:
- **User authentication** — add login/register with bcrypt password hashing
- **Payment gateway** — integrate Razorpay or Stripe
- **Admin panel** — let restaurant owners add/edit/delete menu items
- **Real-time tracking** — use Socket.io for live order status updates
- **Email confirmation** — send order receipts with Nodemailer

---

## 📄 Database Schema Summary

```
users        → id, name, email, password, phone, address
menu         → id, name, description, price, category, image_url, is_available
cart         → id, session_id, menu_id, quantity
orders       → id, session_id, customer info, subtotal, discount, total, status
order_items  → id, order_id, menu_id, item_name (snapshot), item_price, quantity
```

---

Made with ❤️ for beginners learning full-stack web development.
