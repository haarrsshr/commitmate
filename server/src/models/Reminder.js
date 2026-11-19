import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    commitmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Commitment',
      required: true,
      index: true,
    },
    scheduledAt: {
      type: Date,
      required: true,
    },
    channel: {
      type: String,
      enum: ['email'],
      default: 'email',
    },
    status: {
      type: String,
      enum: ['scheduled', 'processing', 'sent', 'failed', 'cancelled'],
      default: 'scheduled',
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    lockedAt: {
      type: Date,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reminderSchema.index({ status: 1, scheduledAt: 1 });
reminderSchema.index({ userId: 1, commitmentId: 1 });

const Reminder = mongoose.model('Reminder', reminderSchema);

export default Reminder;
