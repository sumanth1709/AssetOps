const router = require('express').Router();
router.get('/', (req, res) =>
  res.json({
    success: true,
    message: 'AssetOps API is healthy',
    data: { status: 'ok' },
  }),
);
module.exports = router;
