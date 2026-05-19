# 🎓 Campus Goodies E-commerce System

## Assignment 3: Implementation & Assignment 4: Testing

**Group Members:**
- Jazuvara Tom (221102418)
- Sapalo Johannes (222016515)
- LNB Moses (224103385)
- Leonard Thomas (219045984)

---

## 📋 Project Overview

Campus Goodies is a full-stack e-commerce web application designed specifically for university students. It addresses common shopping challenges like limited local stock, high prices, and inefficient delivery by offering:

- **Same-day Order Consolidation**: All orders placed by a user on the same day are automatically grouped into a single delivery
- **Free Delivery Threshold**: Free delivery on orders over N$500
- **Student Bundles**: Exclusive discounted bundles for students
- **Secure Payments**: Card and mobile payment processing
- **Order Tracking**: Real-time order status updates

---

## 🏗️ Architecture

The system follows a **3-Tier Architecture** as designed in Assignment 2:

```
┌─────────────────────────────────────┐
│   PRESENTATION LAYER                │
│   (HTML, CSS, JavaScript, EJS)     │
└─────────────┬───────────────────────┘
              │
┌─────────────▼───────────────────────┐
│   APPLICATION LAYER                 │
│   (Node.js, Express)               │
│   - User Management                │
│   - Product Management             │
│   - Cart Management                │
│   - Order Management               │
│   - Payment Processing             │
│   - Inventory Management           │
└─────────────┬───────────────────────┘
              │
┌─────────────▼───────────────────────┐
│   DATA LAYER                        │
│   (SQLite3 Database)               │
│   - Users, Products, Orders        │
│   - Cart, Categories               │
│   - Consolidated Orders            │
└─────────────────────────────────────┘
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Clone or extract the project:**
   ```bash
   cd campus-goodies-ecommerce
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

4. **Open in browser:**
   ```
   http://localhost:3000
   ```

### Default Admin Account
For testing admin features, create a user with username `admin`.

---

## 📁 Project Structure

```
campus-goodies-ecommerce/
├── server.js                 # Main Express server
├── package.json              # Dependencies & scripts
├── .env                      # Environment variables
├── .gitignore               # Git ignore rules
├── database/
│   └── campus_goodies.db    # SQLite database (auto-created)
├── public/
│   ├── css/
│   │   └── style.css        # Responsive styles
│   └── js/
│       └── main.js          # Client-side JavaScript
├── views/
│   ├── layout.ejs           # Base template
│   ├── index.ejs            # Landing page
│   ├── login.ejs            # Login page
│   ├── register.ejs         # Registration page
│   ├── products.ejs         # Product catalog
│   ├── product-detail.ejs   # Single product view
│   ├── dashboard.ejs        # User dashboard
│   └── error.ejs            # Error page
└── tests/
    └── test-cases.md        # Assignment 4 test cases
```

---

## ✅ Implemented Features

### Functional Requirements (from SRS)
1. ✅ **Catalog Browsing & Search** - Browse by category, keyword search, sorting
2. ✅ **User Accounts** - Registration, login, profile management with bcrypt encryption
3. ✅ **Shopping Cart** - Add/remove items, quantity control, real-time totals
4. ✅ **Order Management** - Unique order numbers, order history, status tracking
5. ✅ **Payment Processing** - Card & mobile payment simulation with validation
6. ✅ **Order Tracking** - Timeline-based tracking with status updates
7. ✅ **Inventory Management** - Auto-update stock, prevent overselling
8. ✅ **Order Consolidation** - Same-day orders grouped into single delivery (CORE)
9. ✅ **Free Delivery Logic** - Automatic calculation based on N$500 threshold

### Non-Functional Requirements
1. ✅ **Performance** - Response time < 2 seconds (SQLite in-memory operations)
2. ✅ **Security** - Helmet headers, rate limiting, bcrypt password hashing, session management
3. ✅ **Usability** - Responsive design, mobile-friendly, intuitive UI
4. ✅ **Reliability** - Error handling, transaction support, health check endpoint
5. ✅ **Scalability** - Modular architecture, database indexing

---

## 🔧 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login user |
| POST | /api/auth/logout | Logout user |
| GET | /api/auth/me | Get current user |
| PUT | /api/auth/profile | Update profile |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /products | Browse products (with filters) |
| GET | /products/:id | Single product details |

### Cart
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/cart | Get cart items |
| POST | /api/cart | Add item to cart |
| PUT | /api/cart/:id | Update quantity |
| DELETE | /api/cart/:id | Remove item |
| DELETE | /api/cart | Clear cart |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/orders | Place order (with consolidation) |
| GET | /api/orders | Get user orders |
| GET | /api/orders/:id | Order details |
| GET | /api/orders/:id/track | Track order |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/payments/process | Process payment |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/admin/orders | All orders |
| PUT | /api/admin/orders/:id/status | Update status |
| GET | /api/admin/inventory | Inventory report |

---

## 🧪 Testing

See `tests/test-cases.md` for detailed test cases covering:
- Unit/Component Testing
- Integration Testing
- Usability Testing
- End-to-End (E2E) Testing

Run tests with:
```bash
npm test
```

---

## 📚 Technologies Used

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, JavaScript, EJS |
| Backend | Node.js, Express.js |
| Database | SQLite3 |
| Security | bcryptjs, helmet, express-rate-limit |
| Session | express-session |
| Utilities | uuid, dotenv |

---

## 📝 Assignment Deliverables

### Assignment 3: Implementation (Due: 22 May 2026)
- ✅ Functional prototype with all SRS requirements
- ✅ Node.js/Express backend
- ✅ Responsive HTML/CSS/JavaScript frontend
- ✅ SQLite database with sample data
- ✅ Version control ready (.gitignore)

### Assignment 4: Testing (Due: 29 May 2026)
- ✅ Unit/Component test cases
- ✅ Integration test cases
- ✅ Usability test cases
- ✅ End-to-End test cases
- ✅ Test data, expected outcomes, and recommended actions

---

**© 2026 Campus Goodies - Built for students, by students.**
