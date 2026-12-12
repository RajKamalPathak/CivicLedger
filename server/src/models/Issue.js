import mongoose from 'mongoose';

export const ISSUE_CATEGORIES = [
  'streetlight',
  'water_outage',
  'pothole',
  'drainage',
  'electrical',
  'hostel_maintenance',
  'waste',
  'other',
];

export const ISSUE_SEVERITIES = ['low', 'medium', 'high', 'critical'];

export const ISSUE_STATUSES = ['open', 'acknowledged', 'in_progress', 'resolved', 'rejected'];

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    proofPhotoUrl: {
      type: String,
      default: '',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    ticketCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ISSUE_CATEGORIES,
    },
    severity: {
      type: String,
      required: true,
      enum: ISSUE_SEVERITIES,
      default: 'medium',
    },
    status: {
      type: String,
      required: true,
      enum: ISSUE_STATUSES,
      default: 'open',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // STRICTLY [longitude, latitude]
        required: [true, 'GeoJSON coordinates [lng, lat] are required'],
        validate: {
          validator: (v) =>
            Array.isArray(v) &&
            v.length === 2 &&
            Number.isFinite(v[0]) &&
            Number.isFinite(v[1]) &&
            v[0] >= -180 &&
            v[0] <= 180 &&
            v[1] >= -90 &&
            v[1] <= 90,
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
    },
    addressLabel: {
      type: String,
      required: [true, 'Address or landmark label is required'],
      trim: true,
      maxlength: 240,
    },
    zone: {
      type: String,
      required: [true, 'Zone is required'],
      trim: true,
      maxlength: 80,
    },
    beforePhoto: {
      url: { type: String, required: [true, 'Before photo URL is required'] },
      publicId: { type: String, default: '' },
      uploadedAt: { type: Date, default: Date.now },
    },
    afterPhoto: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      uploadedAt: { type: Date, default: null },
      uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    upvoters: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    upvoteCount: {
      type: Number,
      default: 1,
      min: 0,
    },
    duplicateReportsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    bypassedDuplicateWarning: {
      type: Boolean,
      default: false,
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Mandatory Indexes
issueSchema.index({ location: '2dsphere' });
issueSchema.index({ status: 1, category: 1, upvoteCount: -1 });
issueSchema.index({ zone: 1, status: 1 });
issueSchema.index({
  title: 'text',
  description: 'text',
  addressLabel: 'text',
  ticketCode: 'text',
});

const Issue = mongoose.model('Issue', issueSchema);
export default Issue;
