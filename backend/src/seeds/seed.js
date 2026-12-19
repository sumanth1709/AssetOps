require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Asset = require('../models/Asset');
const Incident = require('../models/Incident');
const Maintenance = require('../models/Maintenance');
const ActivityLog = require('../models/ActivityLog');
const { connectDatabase } = require('../config/database');

async function seed() {
  if (process.env.NODE_ENV !== 'development')
    throw new Error('Seed is allowed only in development');
  if (
    !process.env.SEED_ADMIN_PASSWORD ||
    process.env.SEED_ADMIN_PASSWORD.startsWith('replace_') ||
    process.env.SEED_ADMIN_PASSWORD.length < 8
  )
    throw new Error('Set a strong SEED_ADMIN_PASSWORD');
  const reset = process.argv.includes('--reset');
  if (reset && process.env.ALLOW_DEMO_RESET !== 'yes')
    throw new Error(
      'Set ALLOW_DEMO_RESET=yes for an explicitly disposable database',
    );
  await connectDatabase();
  if (reset && mongoose.connection.name !== 'assetops_demo')
    throw new Error('Reset is restricted to the assetops_demo database');
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Asset.deleteMany({}),
      Incident.deleteMany({}),
      Maintenance.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'AssetOps Administrator',
      email: adminEmail,
      password: adminPassword,
      role: 'administrator',
    });
  }

  const employeeSpecs = [
    ['Asha Rao', 'asha@example.com'],
    ['Kiran Patel', 'kiran@example.com'],
    ['Meera Shah', 'meera@example.com'],
  ];
  const employees = [];
  for (const [name, email] of employeeSpecs) {
    let employee = await User.findOne({ email });
    if (!employee)
      employee = await User.create({
        name,
        email,
        password: 'Employee123!',
        role: 'employee',
        department: 'IT Operations',
      });
    employees.push(employee);
  }

  const technicians = [];
  for (const [name, email] of [
    ['Dev Kumar', 'dev@example.com'],
    ['Nina Sen', 'nina@example.com'],
  ]) {
    let technician = await User.findOne({ email });
    if (!technician)
      technician = await User.create({
        name,
        email,
        password: 'Employee123!',
        role: 'technician',
        department: 'IT Support',
      });
    technicians.push(technician);
  }
  const categories = [
    'Laptop',
    'Desktop',
    'Server',
    'Network Equipment',
    'Printer',
    'Monitor',
    'Storage Device',
    'Other',
  ];
  const assets = [];
  for (let i = 1; i <= 15; i += 1) {
    const assetTag = `ASSET-${String(i).padStart(3, '0')}`;
    let asset = await Asset.findOne({ assetTag });
    if (!asset) {
      asset = await Asset.create({
        name: `Demo ${categories[(i - 1) % categories.length]} ${i}`,
        assetTag,
        category: categories[(i - 1) % categories.length],
        manufacturer: 'Demo Manufacturer',
        model: `Model-${i}`,
        serialNumber: `SER-${i}`,
        purchaseDate: new Date(2024, i % 12, 10),
        purchaseCost: 500 + i * 100,
        location: `Floor ${(i % 4) + 1}`,
        assignedEmployee:
          i <= 9 ? employees[(i - 1) % employees.length]._id : null,
        status: i <= 9 ? 'Assigned' : 'Available',
      });
    }
    assets.push(asset);
  }

  const incidents = [];
  for (let i = 1; i <= 10; i += 1) {
    const ref = `INC-DEMO-${i}`;
    let incident = await Incident.findOne({ referenceNumber: ref });
    if (!incident) {
      incident = await Incident.create({
        referenceNumber: ref,
        createdAt: new Date(Date.now() - ((10 - i) % 7) * 86400000),
        title: `Demo incident ${i}`,
        description:
          'Fictional demonstration incident for application testing.',
        relatedAsset: assets[(i - 1) % assets.length]._id,
        reportedBy: employees[(i - 1) % employees.length]._id,
        assignedTo:
          i > 4 || i % 2 === 0
            ? technicians[(i - 1) % technicians.length]._id
            : null,
        category: ['Hardware', 'Software', 'Network', 'Security'][i % 4],
        priority: ['Low', 'Medium', 'High', 'Critical'][i % 4],
        status: i <= 4 ? 'Open' : i <= 7 ? 'In Progress' : 'Resolved',
        resolutionNotes: i > 7 ? 'Demo resolution completed.' : '',
        resolvedAt: i > 7 ? new Date() : null,
      });
    }
    incidents.push(incident);
  }

  for (let i = 1; i <= 5; i += 1) {
    const existing = await Maintenance.findOne({
      title: `Demo maintenance ${i}`,
    });
    if (!existing) {
      await Maintenance.create({
        relatedAsset: assets[(i - 1) % assets.length]._id,
        title: `Demo maintenance ${i}`,
        description: 'Fictional scheduled maintenance.',
        maintenanceType: [
          'Preventive',
          'Corrective',
          'Routine',
          'Emergency',
          'Preventive',
        ][i - 1],
        scheduledDate: new Date(Date.now() + i * 86400000),
        assignedEmployee: technicians[(i - 1) % technicians.length]._id,
        estimatedCost: i * 50,
        status: 'Scheduled',
      });
    }
  }

  if (
    !(await ActivityLog.exists({ action: 'SEED_COMPLETED', user: admin._id }))
  )
    await ActivityLog.create({
      user: admin._id,
      action: 'SEED_COMPLETED',
      entityType: 'System',
      entity: admin._id,
      description: 'Development seed data prepared',
    });
  console.log(
    `Seed complete: ${assets.length} assets, ${incidents.length} incidents`,
  );
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
});
