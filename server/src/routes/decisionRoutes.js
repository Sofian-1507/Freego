const express = require('express');
const controller = require('../controllers/decisionController');
const rules = require('../middleware/decisionValidators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // every route below needs a logged-in user

router.get('/stats', controller.stats); // before '/:id', or "stats" would be read as an id
router.get('/', rules.listRules, validate, controller.listDecisions);
router.post('/', rules.createRules, validate, controller.createDecision);
router.get('/:id', rules.idRule, validate, controller.getDecision);
router.put('/:id', rules.updateRules, validate, controller.updateDecision);
router.delete('/:id', rules.idRule, validate, controller.removeDecision);
router.patch('/:id/status', rules.statusRules, validate, controller.changeStatus);
router.post('/:id/supersede', rules.supersedeRules, validate, controller.supersede);
router.post('/:id/relate', rules.relateRules, validate, controller.relate);
router.delete('/:id/relate/:otherDecisionId', rules.unrelateRules, validate, controller.unrelate);

module.exports = router;
