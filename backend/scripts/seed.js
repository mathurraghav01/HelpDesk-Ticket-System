// Creates (or promotes) the admin account:  npm run seed
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const env = require('../src/config/env');

(async () => {
  await connectDB();
  const email = (process.env.ADMIN_EMAIL || 'admin@helpdesk.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  let admin = await User.findOne({ email });
  if (admin) {
    admin.role = 'admin';
    await admin.save();
    console.log(`Existing user promoted to admin: ${email}`);
  } else {
    admin = await User.create({ name: 'Admin', email, password, role: 'admin' });
    console.log(`Admin created: ${email}`);
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
