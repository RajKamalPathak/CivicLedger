import Issue from '../models/Issue.js';

export async function getAnalyticsOverview(req, res, next) {
  try {
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setUTCHours(0, 0, 0, 0);
    fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);

    const [faceted] = await Issue.aggregate([
      {
        $facet: {
          summaryRaw: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                open: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
                acknowledged: { $sum: { $cond: [{ $eq: ['$status', 'acknowledged'] }, 1, 0] } },
                in_progress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
                resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
                rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
                totalDuplicatesPrevented: { $sum: '$duplicateReportsCount' },
                totalUpvotes: { $sum: '$upvoteCount' },
                avgResolutionHours: {
                  $avg: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$status', 'resolved'] },
                          { $ne: ['$resolvedAt', null] },
                        ],
                      },
                      { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3600000] },
                      null,
                    ],
                  },
                },
              },
            },
          ],
          byCategory: [
            {
              $group: {
                _id: '$category',
                total: { $sum: 1 },
                active: {
                  $sum: {
                    $cond: [{ $in: ['$status', ['open', 'acknowledged', 'in_progress']] }, 1, 0],
                  },
                },
                resolved: {
                  $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
                },
                upvotes: { $sum: '$upvoteCount' },
              },
            },
            { $sort: { total: -1 } },
          ],
          byZone: [
            {
              $group: {
                _id: '$zone',
                total: { $sum: 1 },
                activeCount: {
                  $sum: {
                    $cond: [{ $in: ['$status', ['open', 'acknowledged', 'in_progress']] }, 1, 0],
                  },
                },
                resolvedCount: {
                  $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
                },
                totalUpvotes: { $sum: '$upvoteCount' },
                duplicatesPrevented: { $sum: '$duplicateReportsCount' },
              },
            },
            { $sort: { activeCount: -1, totalUpvotes: -1 } },
          ],
          reportedDaily: [
            { $match: { createdAt: { $gte: fourteenDaysAgo } } },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                reported: { $sum: 1 },
              },
            },
          ],
          resolvedDaily: [
            {
              $match: {
                status: 'resolved',
                resolvedAt: { $gte: fourteenDaysAgo },
              },
            },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt' } },
                resolved: { $sum: 1 },
              },
            },
          ],
          topPriority: [
            { $match: { status: { $in: ['open', 'acknowledged', 'in_progress'] } } },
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
              },
            },
            {
              $addFields: {
                priorityScore: { $add: ['$severityWeight', { $multiply: ['$upvoteCount', 2] }] },
              },
            },
            { $sort: { priorityScore: -1, upvoteCount: -1 } },
            { $limit: 5 },
            {
              $project: {
                _id: 1,
                ticketCode: 1,
                title: 1,
                category: 1,
                severity: 1,
                status: 1,
                zone: 1,
                addressLabel: 1,
                upvoteCount: 1,
                duplicateReportsCount: 1,
                priorityScore: 1,
                createdAt: 1,
              },
            },
          ],
        },
      },
    ]);

    const summaryDoc = faceted?.summaryRaw?.[0] || {};
    const summary = {
      total: summaryDoc.total || 0,
      open: summaryDoc.open || 0,
      acknowledged: summaryDoc.acknowledged || 0,
      in_progress: summaryDoc.in_progress || 0,
      resolved: summaryDoc.resolved || 0,
      rejected: summaryDoc.rejected || 0,
      totalDuplicatesPrevented: summaryDoc.totalDuplicatesPrevented || 0,
      totalUpvotes: summaryDoc.totalUpvotes || 0,
      avgResolutionHours:
        summaryDoc.avgResolutionHours !== null && summaryDoc.avgResolutionHours !== undefined
          ? Number(summaryDoc.avgResolutionHours.toFixed(1))
          : 0,
    };

    // Build contiguous 14-day series
    const reportedMap = new Map((faceted?.reportedDaily || []).map((d) => [d._id, d.reported]));
    const resolvedMap = new Map((faceted?.resolvedDaily || []).map((d) => [d._id, d.resolved]));
    const dailyTrend = [];

    for (let i = 0; i < 14; i += 1) {
      const dt = new Date(fourteenDaysAgo);
      dt.setUTCDate(fourteenDaysAgo.getUTCDate() + i);
      const isoDate = dt.toISOString().slice(0, 10);
      dailyTrend.push({
        date: isoDate,
        label: isoDate.slice(5), // MM-DD
        reported: reportedMap.get(isoDate) || 0,
        resolved: resolvedMap.get(isoDate) || 0,
      });
    }

    return res.status(200).json({
      summary,
      byCategory: (faceted?.byCategory || []).map((c) => ({
        category: c._id,
        total: c.total,
        active: c.active,
        resolved: c.resolved,
        upvotes: c.upvotes,
      })),
      byZone: (faceted?.byZone || []).map((z) => ({
        zone: z._id,
        total: z.total,
        activeCount: z.activeCount,
        resolvedCount: z.resolvedCount,
        totalUpvotes: z.totalUpvotes,
        duplicatesPrevented: z.duplicatesPrevented,
      })),
      dailyTrend,
      topPriority: faceted?.topPriority || [],
    });
  } catch (err) {
    return next(err);
  }
}
