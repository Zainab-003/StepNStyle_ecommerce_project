const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. HOME PAGE 
router.get('/', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products LIMIT 4');
        res.render('home', { 
            title: 'Featured Products', 
            products: products, 
            showBanner: true 
        }); 
    } catch (err) {
        console.error(err);
        res.send("Error loading home page");
    }
});

// 2. ALL PRODUCTS PAGE 
router.get('/products', async (req, res) => {
    try {
        const categoryFilter = req.query.category;
        const sortFilter = req.query.sort; 
        
        let query = 'SELECT * FROM products';
        let queryParams = [];

        // Apply Category Filter
        if (categoryFilter) {
            query = `
                SELECT p.* 
                FROM products p 
                JOIN categories c ON p.category_id = c.id 
                WHERE c.name = ?
            `;
            queryParams.push(categoryFilter);
        }

        // Apply Sorting
        if (sortFilter === 'price_asc') {
            query += ' ORDER BY price ASC';
        } else if (sortFilter === 'price_desc') {
            query += ' ORDER BY price DESC';
        } else {
            query += ' ORDER BY id DESC'; 
        }

        const [products] = await db.query(query, queryParams);
        
        res.render('home', { 
            title: categoryFilter ? `${categoryFilter}` : 'All Products', 
            products: products, 
            showBanner: false,
            currentCategory: categoryFilter || 'All',
            currentSort: sortFilter || 'default' 
        }); 
    } catch (err) {
        console.error(err);
        res.send("Error loading products");
    }
});

// 3. PRODUCT DETAILS PAGE 
router.get('/product/:id', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        
        if (products.length === 0) {
            return res.send('Product not found');
        }

        const [reviews] = await db.query(`
            SELECT r.*, u.name as reviewer_name 
            FROM reviews r 
            JOIN users u ON r.user_id = u.id 
            WHERE r.product_id = ? 
            ORDER BY r.created_at DESC
        `, [req.params.id]);

        res.render('product-details', { 
            title: products[0].name, 
            product: products[0],
            reviews: reviews 
        });
    } catch (err) {
        console.error(err);
        res.send("Error loading product");
    }
});

// 4. SEARCH ROUTE
router.get('/search', async (req, res) => {
    try {
        let searchQuery = req.query.q || '';
        searchQuery = searchQuery.trim().toLowerCase();

        let searchTerm = `%${searchQuery}%`;
        if (searchQuery === 'bag' || searchQuery === 'bags') {
            searchTerm = '%bag%'; 
        } else if (searchQuery === 'shoe' || searchQuery === 'shoes') {
            searchTerm = '%shoe%'; 
        }

        const [products] = await db.query(`
            SELECT p.* 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.name LIKE ? 
               OR p.description LIKE ? 
               OR c.name LIKE ?
        `, [searchTerm, searchTerm, searchTerm]);

        res.render('home', { 
            title: `Search Results for: ${searchQuery}`, 
            products: products, 
            showBanner: false 
        }); 
    } catch (err) {
        console.error(err);
        res.send("Error loading search results");
    }
});

// 5. CATEGORY ROUTE 
router.get('/category/:name', async (req, res) => {
    try {
        const categoryName = req.params.name;
        const [products] = await db.query(`
            SELECT p.* 
            FROM products p 
            JOIN categories c ON p.category_id = c.id 
            WHERE c.name = ?
        `, [categoryName]);
        
        res.render('home', { 
            title: `${categoryName}`, 
            products: products, 
            showBanner: false,
            currentCategory: categoryName
        }); 
    } catch (err) {
        console.error(err);
        res.send("Error loading category");
    }
});

module.exports = router;