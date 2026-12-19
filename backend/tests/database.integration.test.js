const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
process.env.JWT_SECRET = 'test-secret-only-for-isolated-integration-database';
process.env.NODE_ENV = 'test';
const app = require('../src/app');
const User = require('../src/models/User');
const Asset = require('../src/models/Asset');
const Incident = require('../src/models/Incident');
const Maintenance = require('../src/models/Maintenance');
const ActivityLog = require('../src/models/ActivityLog');
let mongo,
  admin,
  employee,
  other,
  technician,
  employeeId,
  technicianId,
  assetId,
  incidentId,
  maintenanceId;
const pass = 'Testing123!';
jest.setTimeout(300000);

beforeAll(async () => {
 mongo = await MongoMemoryServer.create({
  binary: { version: '7.0.28' },
  instance: {
    args: process.platform === 'win32'
      ? []
      : [
          '--nounixsocket',
          '--setParameter',
          'diagnosticDataCollectionEnabled=false'
        ]
  }
});
  await mongoose.connect(mongo.getUri(), { dbName: 'assetops_test' });
  await Promise.all(
    [User, Asset, Incident, Maintenance, ActivityLog].map((model) =>
      model.init(),
    ),
  );
  await User.create({
    name: 'Administrator',
    email: 'admin@example.com',
    password: pass,
    role: 'administrator',
  });
  admin = request.agent(app);
  employee = request.agent(app);
  other = request.agent(app);
  technician = request.agent(app);
  expect(
    (
      await admin
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: pass })
    ).status,
  ).toBe(200);
});
afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('registration hashes passwords and cannot elevate role; duplicate email rejected', async () => {
  const response = await employee
    .post('/api/v1/auth/register')
    .send({
      name: 'Employee',
      email: 'employee@example.com',
      password: pass,
      role: 'administrator',
    });
  expect(response.status).toBe(201);
  expect(response.body.data.user.role).toBe('employee');
  expect(response.body.data.token).toBeUndefined();
  expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
  employeeId = response.body.data.user.id;
  const stored = await User.findById(employeeId).select('+password');
  expect(stored.password).not.toBe(pass);
  expect(await stored.comparePassword(pass)).toBe(true);
  expect(
    (
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Duplicate',
          email: 'employee@example.com',
          password: pass,
        })
    ).status,
  ).toBe(409);
  expect(
    (
      await other
        .post('/api/v1/auth/register')
        .send({ name: 'Other', email: 'other@example.com', password: pass })
    ).status,
  ).toBe(201);
  const tech = await technician
    .post('/api/v1/auth/register')
    .send({ name: 'Technician', email: 'tech@example.com', password: pass });
  technicianId = tech.body.data.user.id;
  expect(
    (
      await admin
        .patch(`/api/v1/users/${technicianId}/role`)
        .send({ role: 'technician' })
    ).status,
  ).toBe(200);
  expect((await technician.get('/api/v1/auth/me')).body.data.user.role).toBe(
    'technician',
  );
});

test('assets persist; unique tags, authorization, filters, and assignment work', async () => {
  const body = {
    name: 'Support Laptop',
    assetTag: 'ASSET-TEST',
    category: 'Laptop',
    purchaseDate: '',
    assignedEmployee: employeeId,
  };
  expect((await employee.post('/api/v1/assets').send(body)).status).toBe(403);
  const created = await admin.post('/api/v1/assets').send(body);
  expect(created.status).toBe(201);
  assetId = created.body.data.asset._id;
  expect((await Asset.findById(assetId)).status).toBe('Assigned');
  expect((await admin.post('/api/v1/assets').send(body)).status).toBe(409);
  expect((await admin.get('/api/v1/assets?search=%5B')).status).toBe(200);
  expect(
    (await employee.get('/api/v1/assets?search=Support')).body.data,
  ).toHaveLength(1);
  expect((await other.get(`/api/v1/assets/${assetId}`)).status).toBe(404);
  expect((await admin.get('/api/v1/assets?limit=0')).status).toBe(400);
  expect((await admin.get('/api/v1/assets/invalid')).status).toBe(400);
});

test('incident permissions, protected fields, comments, status transitions and resolution', async () => {
  const body = {
    title: 'Laptop slow',
    description: 'Investigate the slowdown',
    relatedAsset: assetId,
    category: 'Performance',
    priority: 'High',
    assignedTo: technicianId,
    resolutionNotes: 'injected',
    status: 'Closed',
  };
  expect((await other.post('/api/v1/incidents').send(body)).status).toBe(403);
  const created = await employee.post('/api/v1/incidents').send(body);
  expect(created.status).toBe(201);
  const incident = created.body.data.incident;
  incidentId = incident._id;
  expect(incident.status).toBe('Open');
  expect(incident.assignedTo).toBeNull();
  expect(incident.resolutionNotes).toBe('');
  expect((await other.get(`/api/v1/incidents/${incidentId}`)).status).toBe(404);
  expect(
    (
      await admin
        .patch(`/api/v1/incidents/${incidentId}/assign`)
        .send({ assignedTo: employeeId })
    ).status,
  ).toBe(400);
  expect(
    (
      await admin
        .patch(`/api/v1/incidents/${incidentId}/assign`)
        .send({ assignedTo: technicianId })
    ).status,
  ).toBe(200);
  expect((await technician.get(`/api/v1/assets/${assetId}`)).status).toBe(200);
  expect(
    (
      await employee
        .patch(`/api/v1/incidents/${incidentId}/status`)
        .send({ status: 'In Progress' })
    ).status,
  ).toBe(403);
  expect(
    (
      await technician
        .patch(`/api/v1/incidents/${incidentId}/status`)
        .send({ status: 'Resolved', resolutionNotes: 'test' })
    ).status,
  ).toBe(400);
  expect(
    (
      await technician
        .patch(`/api/v1/incidents/${incidentId}/status`)
        .send({ status: 'In Progress' })
    ).status,
  ).toBe(200);
  expect(
    (
      await technician
        .patch(`/api/v1/incidents/${incidentId}/status`)
        .send({ status: 'Resolved' })
    ).status,
  ).toBe(400);
  expect(
    (
      await employee
        .post(`/api/v1/incidents/${incidentId}/comments`)
        .send({ message: 'Thanks for the update' })
    ).status,
  ).toBe(201);
  expect(
    (
      await other
        .post(`/api/v1/incidents/${incidentId}/comments`)
        .send({ message: 'Unauthorized' })
    ).status,
  ).toBe(404);
  expect(
    (
      await technician
        .patch(`/api/v1/incidents/${incidentId}/status`)
        .send({ status: 'Resolved', resolutionNotes: 'Updated drivers' })
    ).status,
  ).toBe(200);
  const stored = await Incident.findById(incidentId);
  expect(stored.resolvedAt).toBeInstanceOf(Date);
  expect(stored.comments).toHaveLength(1);
});

test('maintenance start and cancellation restore asset state; completion and uniqueness work', async () => {
  const body = {
    title: 'Inspection',
    relatedAsset: assetId,
    maintenanceType: 'Preventive',
    scheduledDate: new Date(Date.now() + 60000).toISOString(),
    assignedEmployee: technicianId,
  };
  expect(
    (
      await admin
        .post('/api/v1/maintenance')
        .send({ ...body, estimatedCost: -5 })
    ).status,
  ).toBe(400);
  const created = await admin.post('/api/v1/maintenance').send(body);
  expect(created.status).toBe(201);
  maintenanceId = created.body.data.maintenance._id;
  expect(
    (
      await employee
        .patch(`/api/v1/maintenance/${maintenanceId}/status`)
        .send({ status: 'In Progress' })
    ).status,
  ).toBe(403);
  expect(
    (
      await technician
        .patch(`/api/v1/maintenance/${maintenanceId}/status`)
        .send({ status: 'In Progress' })
    ).status,
  ).toBe(200);
  expect((await Asset.findById(assetId)).status).toBe('Under Maintenance');
  const second = await admin
    .post('/api/v1/maintenance')
    .send({ ...body, title: 'Another inspection' });
  expect(
    (
      await technician
        .patch(`/api/v1/maintenance/${second.body.data.maintenance._id}/status`)
        .send({ status: 'In Progress' })
    ).status,
  ).toBe(409);
  expect(
    (
      await technician
        .patch(`/api/v1/maintenance/${maintenanceId}/status`)
        .send({ status: 'Cancelled' })
    ).status,
  ).toBe(200);
  expect((await Asset.findById(assetId)).status).toBe('Assigned');
  const nextId = second.body.data.maintenance._id;
  expect(
    (
      await technician
        .patch(`/api/v1/maintenance/${nextId}/status`)
        .send({ status: 'In Progress' })
    ).status,
  ).toBe(200);
  expect(
    (
      await technician
        .patch(`/api/v1/maintenance/${nextId}/status`)
        .send({ status: 'Completed', completionNotes: 'Done' })
    ).status,
  ).toBe(200);
  expect((await Asset.findById(assetId)).status).toBe('Assigned');
  expect((await Maintenance.findById(nextId)).completedAt).toBeInstanceOf(Date);
});

test('dashboard scopes, retirement, CSRF and logout', async () => {
  expect(
    (await admin.get('/api/v1/dashboard/stats')).body.data.totalAssets,
  ).toBe(1);
  expect(
    (await employee.get('/api/v1/dashboard/stats')).body.data.totalIncidents,
  ).toBe(1);
  expect(
    (await other.get('/api/v1/dashboard/stats')).body.data.totalAssets,
  ).toBe(0);
  expect(
    (await technician.get('/api/v1/dashboard/stats')).body.data.totalAssets,
  ).toBe(1);
  expect(
    (
      await admin
        .patch(`/api/v1/assets/${assetId}/assign`)
        .set('Origin', 'https://untrusted.example')
        .send({ employeeId: null })
    ).status,
  ).toBe(403);
  expect(
    (await admin.delete(`/api/v1/assets/${assetId}`)).body.data.asset.status,
  ).toBe('Retired');
  expect(
    (await admin.patch(`/api/v1/assets/${assetId}/assign`).send({ employeeId }))
      .status,
  ).toBe(409);
  const chart = await admin.get('/api/v1/dashboard/charts');
  expect(chart.status).toBe(200);
  expect(chart.body.data.incidentTrend).toHaveLength(7);
  expect(chart.body.data.incidentTrend.reduce((sum, day) => sum + day.count, 0)).toBe(1);
  expect(await ActivityLog.countDocuments()).toBeGreaterThan(0);
  expect((await employee.post('/api/v1/auth/logout')).status).toBe(200);
  expect((await employee.get('/api/v1/auth/me')).status).toBe(401);
});
