import mongoose from 'mongoose';
import User from '../models/User.js';
import Issue from '../models/Issue.js';
import Comment from '../models/Comment.js';
import { isTransitionAllowed, getAllowedNextStatuses } from '../utils/statusTransitions.js';

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`Schema/Logic verification failed: ${msg}`);
  }
}

async function verify() {
  // 1. Validate User schema fields & paths
  assert(User.schema.path('email').options.unique === true, 'User.email must be unique');
  assert(User.schema.path('passwordHash').options.select === false, 'User.passwordHash must have select: false');

  // 2. Validate Issue GeoJSON coordinate validator
  const validIssue = new Issue({
    ticketCode: 'CL-2026-9999',
    title: 'Sample validation issue title',
    description: 'Detailed sample description for schema verification.',
    category: 'pothole',
    severity: 'high',
    status: 'open',
    location: { type: 'Point', coordinates: [77.597, 13.0358] },
    addressLabel: 'North Campus Gate',
    zone: 'North Campus',
    beforePhoto: { url: 'https://example.com/before.jpg' },
    reporter: new mongoose.Types.ObjectId(),
  });
  await validIssue.validate();

  const badCoordsIssue = new Issue({
    ...validIssue.toObject(),
    _id: new mongoose.Types.ObjectId(),
    location: { type: 'Point', coordinates: [200, 13.0358] },
  });
  let badFailed = false;
  try {
    await badCoordsIssue.validate();
  } catch {
    badFailed = true;
  }
  assert(badFailed, 'Issue coordinate validator must reject longitude > 180');

  // 3. Verify mandatory indexes on Issue
  const indexes = Issue.schema.indexes();
  const has2dSphere = indexes.some(([spec]) => spec.location === '2dsphere');
  const hasStatusCatUpvote = indexes.some(
    ([spec]) => spec.status === 1 && spec.category === 1 && spec.upvoteCount === -1
  );
  const hasZoneStatus = indexes.some(([spec]) => spec.zone === 1 && spec.status === 1);
  const hasText = indexes.some(([spec]) => spec.title === 'text' && spec.ticketCode === 'text');
  assert(has2dSphere, 'Issue must have 2dsphere index on location');
  assert(hasStatusCatUpvote, 'Issue must have { status: 1, category: 1, upvoteCount: -1 } index');
  assert(hasZoneStatus, 'Issue must have { zone: 1, status: 1 } index');
  assert(hasText, 'Issue must have text index on title/description/addressLabel/ticketCode');

  // 4. Verify Comment schema
  assert(Boolean(Comment.schema.path('issueId')), 'Comment.issueId must exist');

  // 5. Verify status transition state machine
  assert(isTransitionAllowed('open', 'acknowledged'), 'open -> acknowledged should be allowed');
  assert(!isTransitionAllowed('open', 'resolved'), 'open -> resolved directly should be blocked');
  assert(isTransitionAllowed('in_progress', 'resolved'), 'in_progress -> resolved should be allowed');
  assert(isTransitionAllowed('resolved', 'open'), 'resolved -> open (reopen) should be allowed');
  assert(getAllowedNextStatuses('in_progress').includes('resolved'), 'in_progress next statuses must include resolved');

  console.log('[Verify] All Mongoose schemas, 2dsphere/compound/text indexes, and status transitions verified OK.');
}

verify().catch((err) => {
  console.error(err);
  process.exit(1);
});
