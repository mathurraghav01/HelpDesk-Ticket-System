const router = require('express').Router();
const tickets = require('../controllers/ticketController');
const comments = require('../controllers/commentController');
const validate = require('../middleware/validate');
const validateObjectId = require('../middleware/validateObjectId');
const { authenticate } = require('../middleware/auth');
const s = require('../validators/schemas');

router.use(authenticate);

router.post('/', validate(s.createTicket), tickets.create);
router.get('/', validate(s.listQuery, 'query'), tickets.listMine);

router.use('/:id', validateObjectId('id'));
router.get('/:id', tickets.getOne);
router.patch('/:id', validate(s.updateTicket), tickets.update);
router.delete('/:id', tickets.remove);

router.get('/:id/activity', tickets.activity);
router.get('/:id/comments', comments.list);
router.post('/:id/comments', validate(s.comment), comments.add);

module.exports = router;
