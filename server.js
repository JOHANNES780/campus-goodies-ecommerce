/**
 * Campus Goodies E-commerce System
 * Assignment 3: Implementation
 * Group: Jazuvara Tom (221102418), Sapalo Johannes (222016515),
 *        LNB Moses (224103385), Leonard Thomas (219045984)
 * 
 * Tech Stack: Node.js, Express, SQLite3, HTML/CSS/JavaScript
 * Architecture: 3-Tier (Presentation, Application, Data)
 */

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ==================== SECURITY MIDDLEWARE ====================
app.use(helmet({ contentSecurityPolicy: false }));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// ==================== SESSION CONFIGURATION ====================
app.use(session({
    secret: process.env.SESSION_SECRET || 'campus-goodies-secret-key-2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // set to true in production with HTTPS
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// ==================== BODY PARSING ====================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==================== STATIC FILES ====================
app.use(express.static(path.join(__dirname, 'public')));

// ==================== VIEW ENGINE ====================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ==================== DATABASE SETUP ====================
const db = new sqlite3.Database('./database/campus_goodies.db');

// Initialize database tables
function initDatabase() {
    db.serialize(() => {
        // Users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            full_name TEXT,
            phone TEXT,
            address TEXT,
            student_id TEXT,
            university TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Categories table
        db.run(`CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            icon TEXT
        )`);

        // Products table
        db.run(`CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            price REAL NOT NULL,
            category_id INTEGER,
            stock INTEGER DEFAULT 0,
            image_url TEXT,
            is_student_bundle INTEGER DEFAULT 0,
            bundle_discount REAL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories(id)
        )`);

        // Cart table
        db.run(`CREATE TABLE IF NOT EXISTS cart (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER DEFAULT 1,
            added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (product_id) REFERENCES products(id)
        )`);

        // Orders table
        db.run(`CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_number TEXT UNIQUE NOT NULL,
            user_id INTEGER NOT NULL,
            total_amount REAL NOT NULL,
            delivery_fee REAL DEFAULT 0,
            free_delivery_eligible INTEGER DEFAULT 0,
            status TEXT DEFAULT 'pending',
            payment_method TEXT,
            payment_status TEXT DEFAULT 'pending',
            shipping_address TEXT,
            tracking_number TEXT,
            consolidated_order_id INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (consolidated_order_id) REFERENCES consolidated_orders(id)
        )`);

        // Order items table
        db.run(`CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            price_at_time REAL NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id),
            FOREIGN KEY (product_id) REFERENCES products(id)
        )`);

        // Consolidated orders table (CORE REQUIREMENT)
        db.run(`CREATE TABLE IF NOT EXISTS consolidated_orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            consolidation_number TEXT UNIQUE NOT NULL,
            user_id INTEGER NOT NULL,
            order_ids TEXT NOT NULL, -- JSON array of order IDs
            total_amount REAL NOT NULL,
            delivery_fee REAL DEFAULT 0,
            status TEXT DEFAULT 'consolidated',
            tracking_number TEXT,
            consolidated_date DATE NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )`);

        // Order status history
        db.run(`CREATE TABLE IF NOT EXISTS order_status_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            status TEXT NOT NULL,
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id)
        )`);

        // Insert sample categories
        db.get("SELECT COUNT(*) as count FROM categories", (err, row) => {
            if (row.count === 0) {
                const categories = [
                    ['Electronics', 'Laptops, phones, accessories', 'laptop'],
                    ['Books', 'Academic and reference books', 'book'],
                    ['Writing Materials', 'Pens, notebooks, stationery', 'pen'],
                    ['Lifestyle', 'Bags, water bottles, etc.', 'shopping-bag'],
                    ['Student Bundles', 'Special discounted bundles', 'gift']
                ];
                const stmt = db.prepare("INSERT INTO categories (name, description, icon) VALUES (?, ?, ?)");
                categories.forEach(cat => stmt.run(cat));
                stmt.finalize();
            }
        });

        // Insert sample products
        db.get("SELECT COUNT(*) as count FROM products", (err, row) => {
            if (row.count === 0) {
                const products = [
                    ['HP Laptop 15s', '15.6" HD laptop perfect for students', 5999.99, 1, 25, '/images/laptop.jpg', 0, 0],
                    ['Dell Inspiron 14', 'Lightweight student laptop', 5499.99, 1, 18, '/images/laptop2.jpg', 1, 10],
                    ['Programming in C++', 'Comprehensive C++ programming guide', 450.00, 2, 50, '/images/book1.jpg', 0, 0],
                    ['Data Structures & Algorithms', 'Essential CS textbook', 520.00, 2, 40, '/images/book2.jpg', 1, 15],
                    ['BIC Ballpoint Pens (Pack of 10)', 'Smooth writing pens', 45.00, 3, 200, '/images/pen.jpg', 0, 0],
                    ['A4 Notebook (5-pack)', 'Ruled notebooks for lectures', 120.00, 3, 150, '/images/notebook.jpg', 1, 20],
                    ['Student Backpack', 'Durable campus backpack', 350.00, 4, 30, '/images/backpack.jpg', 0, 0],
                    ['Insulated Water Bottle', 'Keep drinks cold for 24hrs', 180.00, 4, 45, '/images/bottle.jpg', 0, 0],
                    ['Student Starter Bundle', 'Laptop + Books + Stationery', 6499.99, 5, 10, '/images/bundle1.jpg', 1, 25],
                    ['Writing Essentials Pack', 'Pens + Notebooks + Highlighters', 199.99, 5, 20, '/images/bundle2.jpg', 1, 30]
                ];
                const stmt = db.prepare(`INSERT INTO products 
                    (name, description, price, category_id, stock, image_url, is_student_bundle, bundle_discount) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
                products.forEach(prod => stmt.run(prod));
                stmt.finalize();
            }
        });
    });
}

initDatabase();

// ==================== AUTHENTICATION MIDDLEWARE ====================
function requireAuth(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        if (req.xhr || req.headers.accept?.includes('json')) {
            res.status(401).json({ error: 'Authentication required' });
        } else {
            res.redirect('/login');
        }
    }
}

function requireAdmin(req, res, next) {
    if (req.session.userId && req.session.isAdmin) {
        next();
    } else {
        res.status(403).json({ error: 'Admin access required' });
    }
}

// ==================== HELPER FUNCTIONS ====================

// Generate unique order number
function generateOrderNumber() {
    return 'CG-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
}

// Generate consolidation number
function generateConsolidationNumber() {
    return 'CON-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4).toUpperCase();
}

// Generate tracking number
function generateTrackingNumber() {
    return 'TRK' + Date.now().toString().slice(-8) + Math.random().toString(36).substr(2, 4).toUpperCase();
}

// Check free delivery eligibility (threshold: 500.00)
const FREE_DELIVERY_THRESHOLD = 500.00;
function calculateDeliveryFee(totalAmount) {
    return totalAmount >= FREE_DELIVERY_THRESHOLD ? 0 : 45.00;
}

// Get today's date in YYYY-MM-DD format
function getTodayDate() {
    return new Date().toISOString().split('T')[0];
}

// ==================== ROUTES ====================

// Home / Landing Page
app.get('/', (req, res) => {
    res.render('index', { 
        user: req.session.user || null,
        title: 'Campus Goodies - Student E-commerce'
    });
});

// Login Page
app.get('/login', (req, res) => {
    if (req.session.userId) return res.redirect('/dashboard');
    res.render('login', { title: 'Login - Campus Goodies', error: null });
});

// Register Page
app.get('/register', (req, res) => {
    if (req.session.userId) return res.redirect('/dashboard');
    res.render('register', { title: 'Register - Campus Goodies', error: null });
});

// Dashboard
app.get('/dashboard', requireAuth, (req, res) => {
    res.render('dashboard', { 
        user: req.session.user,
        title: 'Dashboard - Campus Goodies'
    });
});

// Products / Catalog
app.get('/products', (req, res) => {
    const { category, search, sort } = req.query;
    let query = `
        SELECT p.*, c.name as category_name 
        FROM products p 
        LEFT JOIN categories c ON p.category_id = c.id 
        WHERE 1=1
    `;
    let params = [];

    if (category) {
        query += ' AND p.category_id = ?';
        params.push(category);
    }
    if (search) {
        query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
    }

    query += ' AND p.stock > 0';

    if (sort === 'price_asc') query += ' ORDER BY p.price ASC';
    else if (sort === 'price_desc') query += ' ORDER BY p.price DESC';
    else if (sort === 'name') query += ' ORDER BY p.name ASC';
    else query += ' ORDER BY p.created_at DESC';

    db.all(query, params, (err, products) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'Database error' });
        }

        db.all("SELECT * FROM categories", (err, categories) => {
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                res.json({ products, categories });
            } else {
                res.render('products', { 
                    products, 
                    categories, 
                    user: req.session.user || null,
                    title: 'Products - Campus Goodies',
                    selectedCategory: category,
                    searchQuery: search,
                    sortOption: sort
                });
            }
        });
    });
});

// Single Product
app.get('/products/:id', (req, res) => {
    const productId = req.params.id;
    db.get(
        `SELECT p.*, c.name as category_name 
         FROM products p 
         LEFT JOIN categories c ON p.category_id = c.id 
         WHERE p.id = ?`, 
        [productId], 
        (err, product) => {
            if (err || !product) {
                return res.status(404).render('error', { 
                    message: 'Product not found',
                    title: 'Error - Campus Goodies'
                });
            }
            res.render('product-detail', { 
                product, 
                user: req.session.user || null,
                title: product.name + ' - Campus Goodies'
            });
        }
    );
});

// ==================== AUTHENTICATION API ====================

// Register
app.post('/api/auth/register', async (req, res) => {
    const { username, email, password, fullName, phone, address, studentId, university } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        db.run(
            `INSERT INTO users (username, email, password, full_name, phone, address, student_id, university) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [username, email, hashedPassword, fullName, phone, address, studentId, university],
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        return res.status(409).json({ error: 'Username or email already exists' });
                    }
                    return res.status(500).json({ error: 'Registration failed' });
                }
                res.status(201).json({ 
                    message: 'Registration successful',
                    userId: this.lastID 
                });
            }
        );
    } catch (error) {
        res.status(500).json({ error: 'Server error during registration' });
    }
});

// Login
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    db.get("SELECT * FROM users WHERE username = ? OR email = ?", [username, username], async (err, user) => {
        if (err || !user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        req.session.userId = user.id;
        req.session.user = {
            id: user.id,
            username: user.username,
            email: user.email,
            fullName: user.full_name,
            isAdmin: user.username === 'admin'
        };

        res.json({ 
            message: 'Login successful',
            user: req.session.user
        });
    });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logout successful' });
});

// Get current user
app.get('/api/auth/me', (req, res) => {
    if (req.session.user) {
        res.json({ user: req.session.user });
    } else {
        res.status(401).json({ error: 'Not authenticated' });
    }
});

// Update profile
app.put('/api/auth/profile', requireAuth, (req, res) => {
    const { fullName, phone, address, university } = req.body;
    const userId = req.session.userId;

    db.run(
        `UPDATE users SET full_name = ?, phone = ?, address = ?, university = ? WHERE id = ?`,
        [fullName, phone, address, university, userId],
        function(err) {
            if (err) return res.status(500).json({ error: 'Update failed' });
            res.json({ message: 'Profile updated successfully' });
        }
    );
});

// ==================== SHOPPING CART API ====================

// Get cart
app.get('/api/cart', requireAuth, (req, res) => {
    const userId = req.session.userId;

    db.all(
        `SELECT c.*, p.name, p.price, p.image_url, p.stock, p.bundle_discount, p.is_student_bundle,
                (p.price * (1 - p.bundle_discount/100)) as discounted_price
         FROM cart c 
         JOIN products p ON c.product_id = p.id 
         WHERE c.user_id = ?`,
        [userId],
        (err, items) => {
            if (err) return res.status(500).json({ error: 'Failed to load cart' });

            const total = items.reduce((sum, item) => {
                const price = item.discounted_price || item.price;
                return sum + (price * item.quantity);
            }, 0);

            res.json({ items, total, count: items.length });
        }
    );
});

// Add to cart
app.post('/api/cart', requireAuth, (req, res) => {
    const { productId, quantity = 1 } = req.body;
    const userId = req.session.userId;

    if (!productId) {
        return res.status(400).json({ error: 'Product ID is required' });
    }

    // Check stock availability
    db.get("SELECT stock FROM products WHERE id = ?", [productId], (err, product) => {
        if (err || !product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        if (product.stock < quantity) {
            return res.status(400).json({ error: 'Insufficient stock' });
        }

        // Check if item already in cart
        db.get("SELECT * FROM cart WHERE user_id = ? AND product_id = ?", [userId, productId], (err, existing) => {
            if (existing) {
                const newQuantity = existing.quantity + quantity;
                if (newQuantity > product.stock) {
                    return res.status(400).json({ error: 'Cannot add more than available stock' });
                }
                db.run(
                    "UPDATE cart SET quantity = ? WHERE id = ?",
                    [newQuantity, existing.id],
                    function(err) {
                        if (err) return res.status(500).json({ error: 'Failed to update cart' });
                        res.json({ message: 'Cart updated', quantity: newQuantity });
                    }
                );
            } else {
                db.run(
                    "INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)",
                    [userId, productId, quantity],
                    function(err) {
                        if (err) return res.status(500).json({ error: 'Failed to add to cart' });
                        res.status(201).json({ message: 'Added to cart', cartItemId: this.lastID });
                    }
                );
            }
        });
    });
});

// Update cart quantity
app.put('/api/cart/:id', requireAuth, (req, res) => {
    const cartId = req.params.id;
    const { quantity } = req.body;
    const userId = req.session.userId;

    if (quantity < 1) {
        return res.status(400).json({ error: 'Quantity must be at least 1' });
    }

    db.get(
        `SELECT c.*, p.stock FROM cart c JOIN products p ON c.product_id = p.id WHERE c.id = ? AND c.user_id = ?`,
        [cartId, userId],
        (err, item) => {
            if (err || !item) return res.status(404).json({ error: 'Cart item not found' });

            if (quantity > item.stock) {
                return res.status(400).json({ error: 'Insufficient stock' });
            }

            db.run(
                "UPDATE cart SET quantity = ? WHERE id = ?",
                [quantity, cartId],
                function(err) {
                    if (err) return res.status(500).json({ error: 'Update failed' });
                    res.json({ message: 'Quantity updated' });
                }
            );
        }
    );
});

// Remove from cart
app.delete('/api/cart/:id', requireAuth, (req, res) => {
    const cartId = req.params.id;
    const userId = req.session.userId;

    db.run("DELETE FROM cart WHERE id = ? AND user_id = ?", [cartId, userId], function(err) {
        if (err) return res.status(500).json({ error: 'Failed to remove item' });
        res.json({ message: 'Item removed from cart' });
    });
});

// Clear cart
app.delete('/api/cart', requireAuth, (req, res) => {
    const userId = req.session.userId;
    db.run("DELETE FROM cart WHERE user_id = ?", [userId], function(err) {
        if (err) return res.status(500).json({ error: 'Failed to clear cart' });
        res.json({ message: 'Cart cleared' });
    });
});

// ==================== ORDER MANAGEMENT API ====================

// Place order (with inventory check and consolidation logic)
app.post('/api/orders', requireAuth, (req, res) => {
    const userId = req.session.userId;
    const { paymentMethod, shippingAddress } = req.body;

    if (!paymentMethod || !shippingAddress) {
        return res.status(400).json({ error: 'Payment method and shipping address required' });
    }

    // Get cart items
    db.all(
        `SELECT c.*, p.name, p.price, p.stock, p.bundle_discount, p.is_student_bundle,
                (p.price * (1 - p.bundle_discount/100)) as discounted_price
         FROM cart c 
         JOIN products p ON c.product_id = p.id 
         WHERE c.user_id = ?`,
        [userId],
        (err, cartItems) => {
            if (err || cartItems.length === 0) {
                return res.status(400).json({ error: 'Cart is empty' });
            }

            // Calculate totals
            let subtotal = 0;
            for (const item of cartItems) {
                const price = item.discounted_price || item.price;
                subtotal += price * item.quantity;
            }

            const deliveryFee = calculateDeliveryFee(subtotal);
            const totalAmount = subtotal + deliveryFee;
            const freeDeliveryEligible = deliveryFee === 0 ? 1 : 0;

            const orderNumber = generateOrderNumber();
            const today = getTodayDate();

            // Start transaction
            db.serialize(() => {
                db.run("BEGIN TRANSACTION");

                // Check stock again and update inventory
                let stockError = null;
                for (const item of cartItems) {
                    if (item.stock < item.quantity) {
                        stockError = `Insufficient stock for ${item.name}`;
                        break;
                    }
                }

                if (stockError) {
                    db.run("ROLLBACK");
                    return res.status(400).json({ error: stockError });
                }

                // Create order
                db.run(
                    `INSERT INTO orders (order_number, user_id, total_amount, delivery_fee, 
                     free_delivery_eligible, status, payment_method, payment_status, shipping_address) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [orderNumber, userId, totalAmount, deliveryFee, freeDeliveryEligible, 
                     'pending', paymentMethod, 'pending', shippingAddress],
                    function(err) {
                        if (err) {
                            db.run("ROLLBACK");
                            return res.status(500).json({ error: 'Failed to create order' });
                        }

                        const orderId = this.lastID;

                        // Add order items and update inventory
                        const itemStmt = db.prepare(
                            "INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES (?, ?, ?, ?)"
                        );
                        const updateStockStmt = db.prepare(
                            "UPDATE products SET stock = stock - ? WHERE id = ?"
                        );

                        for (const item of cartItems) {
                            const price = item.discounted_price || item.price;
                            itemStmt.run(orderId, item.product_id, item.quantity, price);
                            updateStockStmt.run(item.quantity, item.product_id);
                        }

                        itemStmt.finalize();
                        updateStockStmt.finalize();

                        // Add status history
                        db.run(
                            "INSERT INTO order_status_history (order_id, status, notes) VALUES (?, ?, ?)",
                            [orderId, 'pending', 'Order placed successfully']
                        );

                        // Clear cart
                        db.run("DELETE FROM cart WHERE user_id = ?", [userId]);

                        // ORDER CONSOLIDATION LOGIC (CORE REQUIREMENT)
                        // Check if user has other orders from today
                        db.all(
                            `SELECT o.* FROM orders o 
                             WHERE o.user_id = ? 
                             AND date(o.created_at) = ? 
                             AND o.id != ? 
                             AND o.consolidated_order_id IS NULL
                             AND o.status != 'cancelled'`,
                            [userId, today, orderId],
                            (err, sameDayOrders) => {
                                if (sameDayOrders && sameDayOrders.length > 0) {
                                    // Consolidate orders
                                    const allOrderIds = [orderId, ...sameDayOrders.map(o => o.id)];
                                    let consolidatedTotal = totalAmount;
                                    sameDayOrders.forEach(o => consolidatedTotal += o.total_amount);

                                    const consolidationNumber = generateConsolidationNumber();
                                    const consolidatedDeliveryFee = calculateDeliveryFee(consolidatedTotal);

                                    db.run(
                                        `INSERT INTO consolidated_orders 
                                         (consolidation_number, user_id, order_ids, total_amount, 
                                          delivery_fee, consolidated_date) 
                                         VALUES (?, ?, ?, ?, ?, ?)`,
                                        [consolidationNumber, userId, JSON.stringify(allOrderIds), 
                                         consolidatedTotal, consolidatedDeliveryFee, today],
                                        function(err) {
                                            if (!err) {
                                                const consolidatedId = this.lastID;
                                                const trackingNumber = generateTrackingNumber();

                                                // Update all orders with consolidated info
                                                const updateStmt = db.prepare(
                                                    "UPDATE orders SET consolidated_order_id = ?, delivery_fee = 0, tracking_number = ? WHERE id = ?"
                                                );
                                                allOrderIds.forEach(id => {
                                                    updateStmt.run(consolidatedId, trackingNumber, id);
                                                });
                                                updateStmt.finalize();

                                                db.run("COMMIT");

                                                res.status(201).json({
                                                    message: 'Order placed and consolidated with same-day orders',
                                                    order: {
                                                        id: orderId,
                                                        orderNumber,
                                                        totalAmount,
                                                        deliveryFee: 0,
                                                        freeDeliveryEligible,
                                                        consolidated: true,
                                                        consolidationNumber,
                                                        trackingNumber
                                                    }
                                                });
                                            } else {
                                                db.run("COMMIT");
                                                res.status(201).json({
                                                    message: 'Order placed successfully',
                                                    order: {
                                                        id: orderId,
                                                        orderNumber,
                                                        totalAmount,
                                                        deliveryFee,
                                                        freeDeliveryEligible,
                                                        consolidated: false
                                                    }
                                                });
                                            }
                                        }
                                    );
                                } else {
                                    db.run("COMMIT");
                                    res.status(201).json({
                                        message: 'Order placed successfully',
                                        order: {
                                            id: orderId,
                                            orderNumber,
                                            totalAmount,
                                            deliveryFee,
                                            freeDeliveryEligible,
                                            consolidated: false
                                        }
                                    });
                                }
                            }
                        );
                    }
                );
            });
        }
    );
});

// Get user orders
app.get('/api/orders', requireAuth, (req, res) => {
    const userId = req.session.userId;

    db.all(
        `SELECT o.*, 
                (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count
         FROM orders o 
         WHERE o.user_id = ? 
         ORDER BY o.created_at DESC`,
        [userId],
        (err, orders) => {
            if (err) return res.status(500).json({ error: 'Failed to load orders' });
            res.json({ orders });
        }
    );
});

// Get single order with items
app.get('/api/orders/:id', requireAuth, (req, res) => {
    const orderId = req.params.id;
    const userId = req.session.userId;

    db.get(
        `SELECT o.*, co.consolidation_number, co.tracking_number as consolidated_tracking
         FROM orders o 
         LEFT JOIN consolidated_orders co ON o.consolidated_order_id = co.id
         WHERE o.id = ? AND o.user_id = ?`,
        [orderId, userId],
        (err, order) => {
            if (err || !order) return res.status(404).json({ error: 'Order not found' });

            db.all(
                `SELECT oi.*, p.name, p.image_url 
                 FROM order_items oi 
                 JOIN products p ON oi.product_id = p.id 
                 WHERE oi.order_id = ?`,
                [orderId],
                (err, items) => {
                    if (err) return res.status(500).json({ error: 'Failed to load order items' });

                    db.all(
                        "SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at DESC",
                        [orderId],
                        (err, history) => {
                            res.json({ order, items, history });
                        }
                    );
                }
            );
        }
    );
});

// Track order
app.get('/api/orders/:id/track', requireAuth, (req, res) => {
    const orderId = req.params.id;
    const userId = req.session.userId;

    db.get(
        `SELECT o.*, co.consolidation_number, co.status as consolidated_status,
                co.tracking_number as consolidated_tracking
         FROM orders o 
         LEFT JOIN consolidated_orders co ON o.consolidated_order_id = co.id
         WHERE o.id = ? AND o.user_id = ?`,
        [orderId, userId],
        (err, order) => {
            if (err || !order) return res.status(404).json({ error: 'Order not found' });

            const trackingInfo = {
                orderNumber: order.order_number,
                status: order.consolidated_order_id ? order.consolidated_status : order.status,
                trackingNumber: order.consolidated_order_id ? order.consolidated_tracking : order.tracking_number,
                consolidated: !!order.consolidated_order_id,
                consolidationNumber: order.consolidation_number,
                estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                timeline: [
                    { status: 'Order Placed', completed: true, date: order.created_at },
                    { status: 'Payment Confirmed', completed: order.payment_status === 'completed', date: null },
                    { status: 'Processing', completed: ['processing', 'shipped', 'delivered'].includes(order.status), date: null },
                    { status: 'Shipped', completed: ['shipped', 'delivered'].includes(order.status), date: null },
                    { status: 'Delivered', completed: order.status === 'delivered', date: null }
                ]
            };

            res.json(trackingInfo);
        }
    );
});

// ==================== CONSOLIDATED ORDERS API ====================

app.get('/api/consolidated-orders', requireAuth, (req, res) => {
    const userId = req.session.userId;

    db.all(
        `SELECT * FROM consolidated_orders 
         WHERE user_id = ? 
         ORDER BY created_at DESC`,
        [userId],
        (err, consolidated) => {
            if (err) return res.status(500).json({ error: 'Failed to load consolidated orders' });
            res.json({ consolidated });
        }
    );
});

// ==================== PAYMENT PROCESSING API ====================

// Simulate payment processing
app.post('/api/payments/process', requireAuth, (req, res) => {
    const { orderId, paymentMethod, cardNumber, mobileNumber } = req.body;
    const userId = req.session.userId;

    // Validate payment info
    if (!orderId || !paymentMethod) {
        return res.status(400).json({ error: 'Order ID and payment method required' });
    }

    if (paymentMethod === 'card' && (!cardNumber || cardNumber.length < 13)) {
        return res.status(400).json({ error: 'Valid card number required' });
    }

    if (paymentMethod === 'mobile' && (!mobileNumber || mobileNumber.length < 10)) {
        return res.status(400).json({ error: 'Valid mobile number required' });
    }

    // Verify order belongs to user
    db.get(
        "SELECT * FROM orders WHERE id = ? AND user_id = ?",
        [orderId, userId],
        (err, order) => {
            if (err || !order) {
                return res.status(404).json({ error: 'Order not found' });
            }

            // Simulate payment processing delay
            setTimeout(() => {
                // 95% success rate for simulation
                const success = Math.random() > 0.05;

                if (success) {
                    db.run(
                        "UPDATE orders SET payment_status = 'completed', status = 'processing' WHERE id = ?",
                        [orderId],
                        function(err) {
                            if (err) return res.status(500).json({ error: 'Payment update failed' });

                            db.run(
                                "INSERT INTO order_status_history (order_id, status, notes) VALUES (?, ?, ?)",
                                [orderId, 'processing', `Payment completed via ${paymentMethod}`]
                            );

                            res.json({
                                success: true,
                                message: 'Payment processed successfully',
                                transactionId: 'TXN-' + Date.now(),
                                orderId,
                                amount: order.total_amount
                            });
                        }
                    );
                } else {
                    db.run(
                        "UPDATE orders SET payment_status = 'failed' WHERE id = ?",
                        [orderId],
                        function(err) {
                            res.status(402).json({
                                success: false,
                                message: 'Payment failed. Please try again.',
                                orderId
                            });
                        }
                    );
                }
            }, 1500); // 1.5s processing simulation
        }
    );
});

// ==================== NOTIFICATIONS API ====================

app.get('/api/notifications', requireAuth, (req, res) => {
    const userId = req.session.userId;

    // Simulate notifications based on orders
    db.all(
        `SELECT o.id, o.order_number, o.status, o.created_at,
                CASE 
                    WHEN o.status = 'pending' THEN 'Your order is pending payment'
                    WHEN o.status = 'processing' THEN 'Your order is being processed'
                    WHEN o.status = 'shipped' THEN 'Your order has been shipped!'
                    WHEN o.status = 'delivered' THEN 'Your order has been delivered'
                    ELSE 'Order status updated'
                END as message
         FROM orders o 
         WHERE o.user_id = ? 
         ORDER BY o.created_at DESC 
         LIMIT 10`,
        [userId],
        (err, notifications) => {
            if (err) return res.status(500).json({ error: 'Failed to load notifications' });
            res.json({ notifications });
        }
    );
});

// ==================== ADMIN API ====================

// Get all orders (admin)
app.get('/api/admin/orders', requireAuth, (req, res) => {
    if (!req.session.user?.isAdmin) {
        return res.status(403).json({ error: 'Admin access required' });
    }

    db.all(
        `SELECT o.*, u.username, u.email 
         FROM orders o 
         JOIN users u ON o.user_id = u.id 
         ORDER BY o.created_at DESC`,
        (err, orders) => {
            if (err) return res.status(500).json({ error: 'Failed to load orders' });
            res.json({ orders });
        }
    );
});

// Update order status (admin)
app.put('/api/admin/orders/:id/status', requireAuth, (req, res) => {
    if (!req.session.user?.isAdmin) {
        return res.status(403).json({ error: 'Admin access required' });
    }

    const orderId = req.params.id;
    const { status, notes } = req.body;

    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }

    db.run(
        "UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [status, orderId],
        function(err) {
            if (err) return res.status(500).json({ error: 'Update failed' });

            db.run(
                "INSERT INTO order_status_history (order_id, status, notes) VALUES (?, ?, ?)",
                [orderId, status, notes || `Status updated to ${status}`]
            );

            res.json({ message: 'Order status updated', status });
        }
    );
});

// Get inventory report (admin)
app.get('/api/admin/inventory', requireAuth, (req, res) => {
    if (!req.session.user?.isAdmin) {
        return res.status(403).json({ error: 'Admin access required' });
    }

    db.all(
        `SELECT p.*, c.name as category_name,
                CASE WHEN p.stock < 10 THEN 'low' WHEN p.stock < 5 THEN 'critical' ELSE 'ok' END as stock_status
         FROM products p 
         LEFT JOIN categories c ON p.category_id = c.id 
         ORDER BY p.stock ASC`,
        (err, products) => {
            if (err) return res.status(500).json({ error: 'Failed to load inventory' });
            res.json({ products });
        }
    );
});

// ==================== HEALTH CHECK ====================
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// ==================== ERROR HANDLING ====================
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).render('error', { 
        message: 'Page not found',
        title: '404 - Campus Goodies'
    });
});

// ==================== START SERVER ====================
app.listen(PORT, () => {
    console.log(`
    ╔══════════════════════════════════════════════════════════════╗
    ║                                                              ║
    ║     🎓 CAMPUS GOODIES E-COMMERCE SYSTEM 🛒                  ║
    ║                                                              ║
    ║     Server running on http://localhost:${PORT}                    ║
    ║                                                              ║
    ║     Assignment 3: Implementation                             ║
    ║     Group: Jazuvara, Sapalo, Moses, Leonard                 ║
    ║                                                              ║
    ╚══════════════════════════════════════════════════════════════╝
    `);
});

module.exports = app;

