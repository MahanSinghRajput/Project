const router = require('express').Router();
const Article = require('../models/Article');
const { auth, requireRole } = require('../middleware/auth');

// Any logged-in user can read all articles (newest first).
router.get('/', auth, async (req, res, next) => {
  try {
    const articles = await Article.find().sort({ createdAt: -1 }).populate('author', 'name');
    res.status(200).json({ success: true, message: 'OK', data: articles });
  } catch (err) { next(err); }
});

// Only an author can publish. The author field must come from the token, not the body.
router.post('/', auth, requireRole('author'), async (req, res, next) => {
  try {
    const article = await Article.create({ title: req.body.title, body: req.body.body, author: req.user.id });
    res.status(201).json({ success: true, message: 'Article published', data: article });
  } catch (err) { next(err); }
});

// Only a reader can like; the same reader must never be counted twice.
router.post('/:id/like', auth, requireRole('reader'), async (req, res, next) => {
  try {
    const article = await Article.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { likes: req.user.id } },
      { new: true }
    );
    if (!article) return res.status(404).json({ success: false, message: 'Article not found', data: null });
    res.status(200).json({ success: true, message: 'Liked', data: { likes: article.likes.length } });
  } catch (err) { next(err); }
});

// Only the author who wrote the article can delete it -> otherwise 403.
router.delete('/:id', auth, requireRole('author'), async (req, res, next) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ success: false, message: 'Article not found', data: null });
    if (article.author.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can delete only your own articles', data: null });
    }
    await article.deleteOne();
    res.status(200).json({ success: true, message: 'Article deleted', data: null });
  } catch (err) { next(err); }
});

module.exports = router;
