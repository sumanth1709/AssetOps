const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/models/User', () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
}));
jest.mock('../src/models/Asset', () => ({
  create: jest.fn(),
  findById: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn(),
}));
jest.mock('../src/models/ActivityLog', () => ({ create: jest.fn() }));

process.env.JWT_SECRET = 'test-secret';
process.env.NODE_ENV = 'test';
const app = require('../src/app');
const User = require('../src/models/User');
const Asset = require('../src/models/Asset');
const ActivityLog = require('../src/models/ActivityLog');

jest.setTimeout(10000);

const id = '507f1f77bcf86cd799439011';
const user = (role) => ({
  _id: id,
  name: 'Test User',
  email: 'test@example.com',
  role,
  department: '',
  phone: '',
  isActive: true,
  toString: () => id,
});
const token = (role) => jwt.sign({ sub: id, role }, process.env.JWT_SECRET);

beforeEach(() => {
  jest.clearAllMocks();
  ActivityLog.create.mockResolvedValue({});
});

test('health endpoint responds successfully', async () => {
  const response = await request(app).get('/api/v1/health');
  expect(response.status).toBe(200);
  expect(response.body.success).toBe(true);
});

test('registers an employee account', async () => {
  User.findOne.mockResolvedValue(null);
  User.create.mockResolvedValue(user('employee'));
  const response = await request(app).post('/api/v1/auth/register').send({
    name: 'Test User',
    email: 'test@example.com',
    password: 'Password123',
  });
  expect(response.status).toBe(201);
  expect(response.body.data.user.role).toBe('employee');
});

test('rejects duplicate registration', async () => {
  User.findOne.mockResolvedValue(user('employee'));
  const response = await request(app).post('/api/v1/auth/register').send({
    name: 'Test User',
    email: 'test@example.com',
    password: 'Password123',
  });
  expect(response.status).toBe(409);
});

test('rejects unauthenticated asset access', async () => {
  const response = await request(app).get('/api/v1/assets');
  expect(response.status).toBe(401);
});

test('employee cannot create assets', async () => {
  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue(user('employee')),
  });
  const response = await request(app)
    .post('/api/v1/assets')
    .set('Authorization', `Bearer ${token('employee')}`)
    .send({ name: 'Laptop', assetTag: 'TAG-1', category: 'Laptop' });
  expect(response.status).toBe(403);
});

test('administrator creates an asset', async () => {
  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue(user('administrator')),
  });
  Asset.create.mockResolvedValue({
    _id: id,
    name: 'Laptop',
    assetTag: 'TAG-1',
    category: 'Laptop',
  });
  const response = await request(app)
    .post('/api/v1/assets')
    .set('Authorization', `Bearer ${token('administrator')}`)
    .send({ name: 'Laptop', assetTag: 'TAG-1', category: 'Laptop' });
  expect(response.status).toBe(201);
  expect(response.body.data.asset.assetTag).toBe('TAG-1');
});
