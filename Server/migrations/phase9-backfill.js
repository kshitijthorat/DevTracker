const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const Task = require('../models/Task');

async function run() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
  await mongoose.connect(process.env.MONGO_URI);
  let modified = 0;
  try {
    const tasks = await Task.find({
      status: 'in_progress',
      $or: [{ startedAt: { $exists: false } }, { startedAt: null }]
    });

    for (const task of tasks) {
      task.startedAt = task.statusChangedAt || task.updatedAt || task.createdAt;
      await task.save();
      modified += 1;
    }
    console.log(`Phase 9 migration complete: ${modified} document(s) modified.`);
  } finally {
    await mongoose.disconnect();
  }
}

run().then(() => process.exit(0)).catch((error) => {
  console.error(error);
  process.exit(1);
});
