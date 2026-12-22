import mongoose from 'mongoose';

const commitmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Commitment title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    type: {
      type: String,
      enum: ['task', 'meeting', 'appointment', 'event'],
      default: 'task',
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'cancelled'],
      default: 'pending',
    },
    startAt: {
      type: Date,
      default: null,
    },
    endAt: {
      type: Date,
      default: null,
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
      trim: true,
    },
    source: {
      type: String,
      enum: ['manual', 'text', 'voice'],
      default: 'manual',
    },
    originalLanguage: {
      type: String,
      enum: ['english', 'hindi', 'hinglish', 'unknown'],
      default: 'unknown',
    },
    markedOverdueAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

commitmentSchema.index({ userId: 1, status: 1, startAt: 1 });
commitmentSchema.index({ userId: 1, startAt: 1 });

const Commitment = mongoose.model('Commitment', commitmentSchema);

export default Commitment;
