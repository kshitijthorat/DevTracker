const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Bug = require('../models/Bug');

async function backfillProject(project) {
  const [tasks, bugs] = await Promise.all([
    Task.find({ projectId: project._id }).sort({ createdAt: 1, _id: 1 }).lean(),
    Bug.find({ projectId: project._id }).sort({ createdAt: 1, _id: 1 }).lean()
  ]);
  const assigned = [...tasks, ...bugs].filter((item) => item.ticketKey);
  let highest = 0;
  for (const item of assigned) {
    const match = /^.+-(\d+)$/.exec(item.ticketKey);
    if (match) {
      const number = item.ticketNumber || Number(match[1]);
      highest = Math.max(highest, number);
    }
  }

  let modified = 0;
  const missing = [
    ...tasks.map((item) => ({ ...item, __kind: 'task' })),
    ...bugs.map((item) => ({ ...item, __kind: 'bug' }))
  ]
    .filter((item) => !item.ticketKey)
    .sort((a, b) =>
      new Date(a.createdAt || 0) - new Date(b.createdAt || 0) ||
      String(a._id).localeCompare(String(b._id))
    );

  for (const item of missing) {
    highest += 1;
    const update = {
      ticketNumber: highest,
      ticketKey: `${project.key}-${highest}`
    };
    const filter = {
      _id: item._id,
      $or: [
        { ticketKey: { $exists: false } },
        { ticketKey: null },
        { ticketKey: '' }
      ]
    };
    let result;
    if (item.__kind === 'task') {
      result = await Task.updateOne(filter, { $set: update });
    } else {
      result = await Bug.updateOne(filter, { $set: update });
    }
    if (result.modifiedCount) modified += 1;
  }

  const tasksMissingStatus = await Task.find({
    projectId: project._id,
    $or: [
      { statusChangedAt: { $exists: false } },
      { statusChangedAt: null }
    ]
  });
  let statusModified = 0;
  for (const task of tasksMissingStatus) {
    task.statusChangedAt = task.updatedAt || task.createdAt || new Date();
    await task.save();
    statusModified += 1;
  }

  await Project.updateOne(
    { _id: project._id },
    { $set: { ticketCounter: highest } }
  );
  return modified + statusModified;
}

async function run() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
  await mongoose.connect(process.env.MONGO_URI);
  let modified = 0;
  try {
    const projects = await Project.find({});
    for (const project of projects) {
      modified += await backfillProject(project);
    }
    console.log(`Phase 8 migration complete: ${modified} document(s) modified.`);
  } finally {
    await mongoose.disconnect();
  }
}

run().then(() => process.exit(0)).catch((error) => {
  console.error(error);
  process.exit(1);
});
