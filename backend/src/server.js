const createApp = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');

(async () => {
  await connectDB();
  console.log('MongoDB connected');
  createApp().listen(env.port, () => console.log(`API running on port ${env.port}`));
})().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
