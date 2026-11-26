const router = require('express').Router();
const admin = require('../controllers/adminController');
const validate = require('../middleware/validate');
const validateObjectId = require('../middleware/validateObjectId');
const { authenticate, authorize } = require('../middleware/auth');
const s = require('../validators/schemas');

router.use(authenticate, authorize('admin'));

router.get('/tickets', validate(s.listQuery, 'query'), admin.listAll);
router.patch('/tickets/:id', validateObjectId('id'), validate(s.adminUpdateTicket), admin.update);
router.get('/stats', admin.stats);

module.exports = router;
