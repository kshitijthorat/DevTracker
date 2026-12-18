const Project = require('../models/Project');

/**
 * Atomically increments the project counter. A gap after a failed create is
 * intentional: the counter may be incremented before document insertion to
 * guarantee concurrency-safe, unique project ticket numbers.
 */
async function generateProjectTicketKey(projectId) {
  const project = await Project.findByIdAndUpdate(
    projectId,
    { $inc: { ticketCounter: 1 } },
    { returnDocument: 'after' }
  );
  if (!project) {
    const error = new Error('Project not found');
    error.statusCode = 404;
    throw error;
  }
  return {
    ticketNumber: project.ticketCounter,
    ticketKey: `${project.key}-${project.ticketCounter}`
  };
}

module.exports = { generateProjectTicketKey };
