const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from /public
app.use(express.static(path.join(__dirname, 'public')));

// Page routes
app.get('/services', (req, res) => res.sendFile(path.join(__dirname, 'public', 'services.html')));
app.get('/about',    (req, res) => res.sendFile(path.join(__dirname, 'public', 'about.html')));
app.get('/contact',  (req, res) => res.sendFile(path.join(__dirname, 'public', 'contact.html')));

// Everything else serves the homepage
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`Mustang Landscaping running at http://localhost:${PORT}`));
