import Issue from '../models/Issue.js';
import Comment from '../models/Comment.js';

export async function addComment(req, res, next) {
  try {
    const { body } = req.body;
    const trimmed = String(body || '').trim();

    if (!trimmed) {
      return res.status(400).json({ message: 'Comment body cannot be empty.' });
    }
    if (trimmed.length > 800) {
      return res.status(400).json({ message: 'Comment cannot exceed 800 characters.' });
    }

    const issue = await Issue.findById(req.params.id).select('_id');
    if (!issue) {
      return res.status(404).json({ message: 'Issue ticket not found.' });
    }

    const comment = await Comment.create({
      issueId: issue._id,
      author: req.user._id,
      authorRole: req.user.role,
      body: trimmed,
      isOfficialUpdate: req.user.role === 'admin',
    });

    const populated = await Comment.findById(comment._id)
      .populate('author', 'name role department')
      .lean();

    return res.status(201).json({ comment: populated });
  } catch (err) {
    return next(err);
  }
}
