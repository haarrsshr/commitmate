import Reminder from '../models/Reminder.js';
import { ApiError } from '../utils/ApiError.js';

export function createReminderController() {
  async function list(req, res, next) {
    try {
      const reminders = await Reminder.find({ userId: req.user._id })
        .populate('commitmentId', 'title type startAt status')
        .sort({ scheduledAt: 1 })
        .limit(100);

      return res.status(200).json({
        status: 'success',
        data: { reminders },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function cancel(req, res, next) {
    try {
      const reminder = await Reminder.findOne({
        _id: req.params.id,
        userId: req.user._id,
      });

      if (!reminder) {
        throw new ApiError(404, 'Reminder not found');
      }

      if (reminder.status === 'scheduled') {
        reminder.status = 'cancelled';
        await reminder.save();
      }

      return res.status(200).json({
        status: 'success',
        data: { reminder },
      });
    } catch (error) {
      return next(error);
    }
  }

  return { list, cancel };
}
