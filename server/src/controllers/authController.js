import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Issue from '../models/Issue.js';
import { signAuthToken } from '../middleware/auth.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, department } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    // Public registration is strictly locked to 'reporter' role (never self-escalate to admin)
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'reporter',
      department: department || 'general',
    });

    const token = signAuthToken(user);

    return res.status(201).json({
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signAuthToken(user);

    return res.status(200).json({
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const userId = req.user._id;

    const [reportsSubmitted, upvotesGiven, dupesAgg] = await Promise.all([
      Issue.countDocuments({ reporter: userId }),
      Issue.countDocuments({ upvoters: userId }),
      Issue.aggregate([
        { $match: { upvoters: userId } },
        { $group: { _id: null, totalDupes: { $sum: '$duplicateReportsCount' } } },
      ]),
    ]);

    return res.status(200).json({
      user: req.user.toSafeObject(),
      stats: {
        reportsSubmitted,
        upvotesGiven,
        duplicatesPrevented: dupesAgg[0]?.totalDupes || 0,
      },
    });
  } catch (err) {
    return next(err);
  }
}
