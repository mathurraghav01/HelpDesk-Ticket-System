const router = require('express').Router();
const c = require('../controllers/notificationController');
const validateObjectId = require('../middleware/validateObjectId');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/', c.list);
router.patch('/read-all', c.markAllRead);
router.patch('/:id/read', validateObjectId('id'), c.markRead);

module.exports = router;
