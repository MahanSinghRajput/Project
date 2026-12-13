const router = require('express').Router();
const c = require('../controllers/issueController');
const validateIssue = require('../middleware/validateIssue');
const validateObjectId = require('../middleware/validateObjectId');

router.post('/issues', validateIssue, c.createIssue);
router.get('/issues', c.getIssues);
router.get('/issues/stats', c.getStats); // keep this ABOVE /issues/:id
router.get('/issues/:id', validateObjectId, c.getIssueById);
router.patch('/issues/:id/return', validateObjectId, c.returnIssue);

module.exports = router;
