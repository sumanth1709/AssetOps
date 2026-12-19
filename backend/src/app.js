require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('node:path');
const fs = require('node:fs');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  }),
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
// CORS protects response access; origin validation also protects cookie-authenticated writes.
app.use((req, res, next) => {
  const origin = req.get('Origin');
  const allowed = process.env.CLIENT_URL || 'http://localhost:5173';
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    origin &&
    origin !== allowed
  ) {
    return res
      .status(403)
      .json({
        success: false,
        message: 'Request origin is not allowed',
        errors: [],
      });
  }
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    req.is(
      'application/x-www-form-urlencoded',
      'multipart/form-data',
      'text/plain',
    )
  ) {
    return res
      .status(415)
      .json({ success: false, message: 'Use application/json', errors: [] });
  }
  next();
});

app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/assets', require('./routes/assetRoutes'));
app.use('/api/v1/incidents', require('./routes/incidentRoutes'));
app.use('/api/v1/maintenance', require('./routes/maintenanceRoutes'));
app.use('/api/v1/users', require('./routes/userRoutes'));
app.use('/api/v1/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/v1/activity-logs', require('./routes/activityRoutes'));
app.use('/api/v1/health', require('./routes/healthRoutes'));

// Optional single-origin production deployment after building the React application.
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (
  process.env.NODE_ENV === 'production' &&
  fs.existsSync(path.join(frontendDist, 'index.html'))
) {
  app.use(express.static(frontendDist));
  app.get(/^(?!\/api(?:\/|$)).*/, (req, res) =>
    res.sendFile(path.join(frontendDist, 'index.html')),
  );
}
app.use(notFound);
app.use(errorHandler);

module.exports = app;
