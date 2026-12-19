const { body } = require('express-validator');
const string = (key, max = 2000) =>
  body(key).optional().isString().isLength({ max });
const nullableId = (key) => body(key).optional({ values: 'falsy' }).isMongoId();
const cost = (key) =>
  body(key).optional({ values: 'falsy' }).isFloat({ min: 0, max: 1000000000 });
const date = (key) =>
  body(key).optional({ values: 'falsy' }).isISO8601({ strict: true });
const assetFields = [
  string('manufacturer', 100),
  string('model', 100),
  string('serialNumber', 100),
  string('location', 100),
  string('description'),
  nullableId('assignedEmployee'),
  date('purchaseDate'),
  cost('purchaseCost'),
];
const maintenanceFields = [
  string('description'),
  string('completionNotes'),
  nullableId('assignedEmployee'),
  cost('estimatedCost'),
  cost('actualCost'),
];
module.exports = {
  string,
  nullableId,
  cost,
  date,
  assetFields,
  maintenanceFields,
};
