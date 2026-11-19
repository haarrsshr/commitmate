import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
      trim: true,
    },
    preferredLanguage: {
      type: String,
      enum: ['english', 'hindi', 'hinglish'],
      default: 'english',
    },
    preferences: {
      emailReminders: {
        type: Boolean,
        default: true,
      },
      defaultReminderMinutes: {
        type: Number,
        default: 30,
        min: 0,
        max: 10080,
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    emailVerified: this.emailVerified,
    timezone: this.timezone,
    preferredLanguage: this.preferredLanguage,
    preferences: {
      emailReminders: this.preferences?.emailReminders ?? true,
      defaultReminderMinutes: this.preferences?.defaultReminderMinutes ?? 30,
    },
    createdAt: this.createdAt,
  };
};

const User = mongoose.model('User', userSchema);

export default User;
