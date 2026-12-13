const router = require('express').Router();
const c = require('../controllers/bookController');

router.post('/books', c.createBook);
router.get('/books', c.getBooks);

module.exports = router;
