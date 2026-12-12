import Issue from '../models/Issue.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import { parseCoordinates } from '../middleware/validate.js';
import { generateNextTicketCode } from '../utils/ticketCode.js';
import { uploadIssuePhoto, deleteCloudinaryAsset } from '../utils/imageUpload.js';
import { isTransitionAllowed, getAllowedNextStatuses } from '../utils/statusTransitions.js';

const ACTIVE_STATUSES = ['open', 'acknowledged', 'in_progress'];

async function findNearbyActiveIssues({ lat, lng, category, radiusMeters = 50 }) {
  const maxDist = Math.min(Math.max(Number(radiusMeters) || 50, 5), 200);

  return Issue.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
        distanceField: 'distanceMeters',
        maxDistance: maxDist,
        spherical: true,
        query: { status: { $in: ACTIVE_STATUSES } },
      },
    },
    {
      $addFields: {
        sameCategory: { $eq: ['$category', category || null] },
        distanceMeters: { $round: ['$distanceMeters', 0] },
      },
    },
    {
      $sort: { sameCategory: -1, distanceMeters: 1 },
    },
    { $limit: 5 },
    {
      $project: {
        _id: 1,
        ticketCode: 1,
        title: 1,
        category: 1,
        severity: 1,
        status: 1,
        upvoteCount: 1,
        duplicateReportsCount: 1,
        beforePhoto: 1,
        addressLabel: 1,
        zone: 1,
        location: 1,
        distanceMeters: 1,
        sameCategory: 1,
        createdAt: 1,
      },
    },
  ]);
}

export async function checkNearbyIssues(req, res, next) {
  try {
    const coords = parseCoordinates(req.body.lat, req.body.lng);
    if (!coords) {
      return res.status(400).json({ message: 'Valid lat and lng coordinates are required.' });
    }

    const { category, radiusMeters = 50 } = req.body;
    const matches = await findNearbyActiveIssues({
      lat: coords.lat,
      lng: coords.lng,
      category,
      radiusMeters,
    });

    return res.status(200).json({
      hasDuplicates: matches.length > 0,
      radiusMeters: Math.min(Math.max(Number(radiusMeters) || 50, 5), 200),
      matches,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createIssue(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      severity = 'medium',
      lat,
      lng,
      addressLabel,
      zone,
      forceCreate,
    } = req.body;

    const coords = parseCoordinates(lat, lng);
    if (!coords) {
      return res.status(400).json({ message: 'Valid latitude and longitude are required.' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'A "before" evidence photo is required.' });
    }

    // Server-side 50m deduplication guard (cannot be skipped unless explicitly forceCreate === 'true')
    const isForced = forceCreate === 'true' || forceCreate === true;
    if (!isForced) {
      const matches = await findNearbyActiveIssues({
        lat: coords.lat,
        lng: coords.lng,
        category,
        radiusMeters: 50,
      });

      if (matches.length > 0) {
        return res.status(409).json({
          code: 'NEARBY_DUPLICATE_FOUND',
          message: `${matches.length} active issue(s) already exist within 50 meters of this pin.`,
          matches,
        });
      }
    }

    const uploadedBefore = await uploadIssuePhoto(req.file, 'before');

    let createdIssue = null;
    let attempts = 0;

    while (!createdIssue && attempts < 5) {
      attempts += 1;
      const ticketCode = await generateNextTicketCode();
      try {
        createdIssue = await Issue.create({
          ticketCode,
          title,
          description,
          category,
          severity,
          status: 'open',
          location: {
            type: 'Point',
            coordinates: [coords.lng, coords.lat], // STRICTLY [lng, lat]
          },
          addressLabel,
          zone,
          beforePhoto: uploadedBefore,
          reporter: req.user._id,
          upvoters: [req.user._id],
          upvoteCount: 1,
          bypassedDuplicateWarning: isForced,
          statusHistory: [
            {
              status: 'open',
              changedBy: req.user._id,
              note: isForced
                ? 'Issue reported (reporter confirmed distinct from nearby active tickets)'
                : 'Issue reported',
              proofPhotoUrl: uploadedBefore.url,
              timestamp: new Date(),
            },
          ],
        });
      } catch (createErr) {
        if (createErr.code === 11000 && createErr.keyPattern?.ticketCode && attempts < 5) {
          continue;
        }
        throw createErr;
      }
    }

    await User.findByIdAndUpdate(req.user._id, { $inc: { reputationScore: 5 } });

    const populated = await Issue.findById(createdIssue._id)
      .populate('reporter', 'name email role department reputationScore')
      .lean();

    return res.status(201).json({ issue: populated });
  } catch (err) {
    return next(err);
  }
}

export async function listIssues(req, res, next) {
  try {
    const {
      status,
      category,
      severity,
      zone,
      search,
      mine,
      upvoted,
      sort = 'priority',
      page = 1,
      limit = 50,
      swLat,
      swLng,
      neLat,
      neLng,
      lat,
      lng,
      radiusMeters,
    } = req.query;

    const filter = {};

    if (status && status !== 'all') {
      const statuses = String(status).split(',').map((s) => s.trim()).filter(Boolean);
      filter.status = statuses.length > 1 ? { $in: statuses } : statuses[0];
    }
    if (category && category !== 'all') {
      filter.category = category;
    }
    if (severity && severity !== 'all') {
      filter.severity = severity;
    }
    if (zone && zone !== 'all') {
      filter.zone = zone;
    }

    if (mine === 'true' && req.user) {
      filter.reporter = req.user._id;
    }
    if (upvoted === 'true' && req.user) {
      filter.upvoters = req.user._id;
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { ticketCode: { $regex: escaped, $options: 'i' } },
        { title: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
        { addressLabel: { $regex: escaped, $options: 'i' } },
        { zone: { $regex: escaped, $options: 'i' } },
      ];
    }

    // Viewport bounding box query ($geoWithin: $box)
    if (
      swLat !== undefined &&
      swLng !== undefined &&
      neLat !== undefined &&
      neLng !== undefined
    ) {
      const sw = parseCoordinates(swLat, swLng);
      const ne = parseCoordinates(neLat, neLng);
      if (sw && ne) {
        filter.location = {
          $geoWithin: {
            $box: [
              [sw.lng, sw.lat],
              [ne.lng, ne.lat],
            ],
          },
        };
      }
    } else if (lat !== undefined && lng !== undefined && radiusMeters !== undefined) {
      const center = parseCoordinates(lat, lng);
      const radiusRad = Math.min(Number(radiusMeters) || 500, 50000) / 6378137;
      if (center) {
        filter.location = {
          $geoWithin: {
            $centerSphere: [[center.lng, center.lat], radiusRad],
          },
        };
      }
    }

    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    if (sort === 'priority') {
      const now = new Date();
      const pipeline = [
        { $match: filter },
        {
          $addFields: {
            severityWeight: {
              $switch: {
                branches: [
                  { case: { $eq: ['$severity', 'critical'] }, then: 40 },
                  { case: { $eq: ['$severity', 'high'] }, then: 25 },
                  { case: { $eq: ['$severity', 'medium'] }, then: 12 },
                ],
                default: 4,
              },
            },
            isUnresolved: {
              $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, 1, 0],
            },
            ageHours: {
              $divide: [{ $subtract: [now, '$createdAt'] }, 3600000],
            },
          },
        },
        {
          $addFields: {
            priorityScore: {
              $add: [
                { $multiply: ['$isUnresolved', 1000] },
                '$severityWeight',
                { $multiply: ['$upvoteCount', 2] },
                {
                  $multiply: [
                    '$isUnresolved',
                    { $min: [{ $divide: ['$ageHours', 12] }, 24] },
                  ],
                },
              ],
            },
          },
        },
        { $sort: { priorityScore: -1, createdAt: -1 } },
        {
          $facet: {
            metadata: [{ $count: 'total' }],
            items: [
              { $skip: skip },
              { $limit: limitNum },
              {
                $lookup: {
                  from: 'users',
                  localField: 'reporter',
                  foreignField: '_id',
                  as: 'reporterDoc',
                },
              },
              {
                $addFields: {
                  reporter: {
                    $let: {
                      vars: { r: { $arrayElemAt: ['$reporterDoc', 0] } },
                      in: {
                        _id: '$$r._id',
                        name: '$$r.name',
                        role: '$$r.role',
                      },
                    },
                  },
                },
              },
              { $project: { reporterDoc: 0, severityWeight: 0, ageHours: 0, isUnresolved: 0 } },
            ],
          },
        },
      ];

      const [result] = await Issue.aggregate(pipeline);
      const total = result?.metadata[0]?.total || 0;
      return res.status(200).json({
        issues: result?.items || [],
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum) || 1,
        },
      });
    }

    const sortSpec =
      sort === 'upvotes'
        ? { upvoteCount: -1, createdAt: -1 }
        : sort === 'oldest'
          ? { createdAt: 1 }
          : { createdAt: -1 };

    const [issues, total] = await Promise.all([
      Issue.find(filter)
        .sort(sortSpec)
        .skip(skip)
        .limit(limitNum)
        .populate('reporter', 'name role')
        .populate('assignedTo', 'name department')
        .lean(),
      Issue.countDocuments(filter),
    ]);

    return res.status(200).json({
      issues,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getIssueById(req, res, next) {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('reporter', 'name email role department reputationScore')
      .populate('assignedTo', 'name email role department')
      .populate('afterPhoto.uploadedBy', 'name role department')
      .populate('statusHistory.changedBy', 'name role department')
      .lean();

    if (!issue) {
      return res.status(404).json({ message: 'Issue ticket not found.' });
    }

    const comments = await Comment.find({ issueId: issue._id })
      .sort({ createdAt: 1 })
      .populate('author', 'name role department')
      .lean();

    return res.status(200).json({
      issue,
      comments,
      allowedTransitions: getAllowedNextStatuses(issue.status),
    });
  } catch (err) {
    return next(err);
  }
}

export async function toggleUpvote(req, res, next) {
  try {
    const issueId = req.params.id;
    const userId = req.user._id;
    const mergedFromDuplicateCheck = Boolean(req.body?.mergedFromDuplicateCheck);

    // Atomic add if user has not upvoted yet
    const added = await Issue.findOneAndUpdate(
      { _id: issueId, upvoters: { $ne: userId } },
      {
        $addToSet: { upvoters: userId },
        $inc: {
          upvoteCount: 1,
          ...(mergedFromDuplicateCheck ? { duplicateReportsCount: 1 } : {}),
        },
      },
      { new: true }
    )
      .populate('reporter', 'name role')
      .lean();

    if (added) {
      if (mergedFromDuplicateCheck) {
        await User.findByIdAndUpdate(userId, { $inc: { reputationScore: 2 } });
      }
      return res.status(200).json({
        upvoted: true,
        alreadyUpvoted: false,
        mergedFromDuplicateCheck,
        issue: added,
      });
    }

    // Check if ticket exists at all
    const existing = await Issue.findById(issueId).populate('reporter', 'name role').lean();
    if (!existing) {
      return res.status(404).json({ message: 'Issue ticket not found.' });
    }

    // If coming from the 50m duplicate check modal and user already upvoted, return 200 gracefully
    if (mergedFromDuplicateCheck) {
      return res.status(200).json({
        upvoted: true,
        alreadyUpvoted: true,
        mergedFromDuplicateCheck: true,
        issue: existing,
      });
    }

    // Atomic toggle off
    const removed = await Issue.findOneAndUpdate(
      { _id: issueId, upvoters: userId },
      {
        $pull: { upvoters: userId },
        $inc: { upvoteCount: -1 },
      },
      { new: true }
    )
      .populate('reporter', 'name role')
      .lean();

    return res.status(200).json({
      upvoted: false,
      alreadyUpvoted: false,
      mergedFromDuplicateCheck: false,
      issue: removed || existing,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateIssueStatus(req, res, next) {
  try {
    const { status: targetStatus, note = '', assignedTo } = req.body;
    const trimmedNote = String(note || '').trim();

    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ message: 'Issue ticket not found.' });
    }

    if (!isTransitionAllowed(issue.status, targetStatus)) {
      const allowed = getAllowedNextStatuses(issue.status);
      return res.status(400).json({
        message: `Invalid status transition from '${issue.status}' to '${targetStatus}'. Allowed: ${allowed.join(', ') || 'none'}.`,
      });
    }

    // Reopen requires an explicit note
    if ((issue.status === 'resolved' || issue.status === 'rejected') && targetStatus === 'open') {
      if (trimmedNote.length < 5) {
        return res.status(400).json({
          message: 'Reopening a closed or rejected ticket requires an explanatory note (min 5 chars).',
        });
      }
      issue.resolvedAt = null;
    }

    // HARD BACKEND RULE: Resolving requires afterPhoto + resolution note (min 10 chars)
    let proofUrl = '';
    if (targetStatus === 'resolved') {
      const hasExistingAfterPhoto = Boolean(issue.afterPhoto?.url);
      if ((!req.file && !hasExistingAfterPhoto) || trimmedNote.length < 10) {
        return res.status(400).json({
          message:
            "Closing a ticket as resolved requires uploading an 'after' resolution photo and resolution notes.",
        });
      }

      if (req.file) {
        const uploadedAfter = await uploadIssuePhoto(req.file, 'after');
        issue.afterPhoto = {
          url: uploadedAfter.url,
          publicId: uploadedAfter.publicId,
          uploadedAt: uploadedAfter.uploadedAt,
          uploadedBy: req.user._id,
        };
        proofUrl = uploadedAfter.url;
      } else {
        proofUrl = issue.afterPhoto.url;
      }
      issue.resolvedAt = new Date();
    }

    if (assignedTo !== undefined) {
      issue.assignedTo = assignedTo || null;
    } else if (!issue.assignedTo) {
      issue.assignedTo = req.user._id;
    }

    issue.status = targetStatus;
    issue.statusHistory.push({
      status: targetStatus,
      changedBy: req.user._id,
      note: trimmedNote || `Status changed to ${targetStatus}`,
      proofPhotoUrl: proofUrl,
      timestamp: new Date(),
    });

    await issue.save();

    const updated = await Issue.findById(issue._id)
      .populate('reporter', 'name email role department reputationScore')
      .populate('assignedTo', 'name email role department')
      .populate('afterPhoto.uploadedBy', 'name role department')
      .populate('statusHistory.changedBy', 'name role department')
      .lean();

    return res.status(200).json({
      issue: updated,
      allowedTransitions: getAllowedNextStatuses(updated.status),
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteIssue(req, res, next) {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ message: 'Issue ticket not found.' });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwner = issue.reporter.toString() === req.user._id.toString();

    if (!isAdmin && !(isOwner && issue.status === 'open')) {
      return res.status(403).json({
        message: 'Only admins or the original reporter (while ticket is still open) can delete this issue.',
      });
    }

    await Promise.all([
      deleteCloudinaryAsset(issue.beforePhoto?.publicId),
      deleteCloudinaryAsset(issue.afterPhoto?.publicId),
      Comment.deleteMany({ issueId: issue._id }),
      issue.deleteOne(),
    ]);

    return res.status(200).json({ message: `Deleted ticket ${issue.ticketCode}.` });
  } catch (err) {
    return next(err);
  }
}
