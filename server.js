const express = require('express');
const path = require('path');
const app = require('./index');

const server = express();

// Mount the existing app under /api so frontend requests to /api/* work locally
server.use('/api', app);

// Serve static frontend from /public
server.use(express.static(path.join(__dirname, 'public')));
server.get('/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const port = process.env.PORT || 3000;
server.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
