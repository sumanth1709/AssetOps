const { query, param } = require('express-validator');
const validate = require('./validate');

const listQuery = [
  query('page').optional().isInt({ min: 1, max: 100000 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  ...['search', 'status', 'priority', 'category', 'sort', 'role'].map((key) =>
    query(key).optional().isString().isLength({ max: 100 }),
  ),
  validate,
];
const idParam = [param('id').isMongoId(), validate];
const literalSearch = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
module.exports = { listQuery, idParam, literalSearch };
