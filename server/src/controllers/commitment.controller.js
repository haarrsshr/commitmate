import Commitment from '../models/Commitment.js';
import {
  cancelRemindersForCommitment,
  scheduleReminderForCommitment,
} from '../services/reminders/scheduler.service.js';
import { ApiError } from '../utils/ApiError.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createCommitmentController() {
  async function list(req, res, next) {
    try {
      const { status = 'all', type = 'all', search, limit = 50 } = req.query;

      const filter = { userId: req.user._id };

      if (status !== 'all') {
        filter.status = status;
      }
      if (type !== 'all') {
        filter.type = type;
      }
      if (search && search.trim()) {
        const pattern = new RegExp(escapeRegex(search.trim()), 'i');
        filter.$or = [{ title: pattern }, { description: pattern }];
      }

      const commitments = await Commitment.find(filter)
        .sort({ startAt: 1, createdAt: -1 })
        .limit(Number(limit));

      return res.status(200).json({
        status: 'success',
        data: { commitments },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function getById(req, res, next) {
    try {
      const commitment = await Commitment.findOne({
        _id: req.params.id,
        userId: req.user._id,
      });

      if (!commitment) {
        throw new ApiError(404, 'Commitment not found');
      }

      return res.status(200).json({
        status: 'success',
        data: { commitment },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function create(req, res, next) {
    try {
      const {
        title,
        description,
        type,
        status,
        startAt,
        endAt,
        timezone,
        source,
        originalLanguage,
        reminderMinutes,
      } = req.body;

      const commitment = await Commitment.create({
        userId: req.user._id,
        title,
        description,
        type,
        status,
        startAt: startAt ?? null,
        endAt: endAt ?? null,
        timezone: timezone || req.user.timezone || 'Asia/Kolkata',
        source,
        originalLanguage,
      });

      const reminder = await scheduleReminderForCommitment({
        user: req.user,
        commitment,
        reminderMinutes,
      });

      return res.status(201).json({
        status: 'success',
        data: { commitment, reminder },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function update(req, res, next) {
    try {
      const commitment = await Commitment.findOne({
        _id: req.params.id,
        userId: req.user._id,
      });

      if (!commitment) {
        throw new ApiError(404, 'Commitment not found');
      }

      const allowedFields = [
        'title',
        'description',
        'type',
        'status',
        'startAt',
        'endAt',
        'timezone',
        'markedOverdueAt',
      ];

      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          commitment[field] = req.body[field];
        }
      }

      if (commitment.status === 'completed') {
        commitment.markedOverdueAt = null;
      }

      if (commitment.startAt && commitment.endAt && commitment.endAt < commitment.startAt) {
        throw new ApiError(400, 'End time must be after start time');
      }

      await commitment.save();

      if (commitment.status !== 'pending') {
        await cancelRemindersForCommitment({
          userId: req.user._id,
          commitmentId: commitment._id,
        });
      } else if (req.body.startAt !== undefined || req.body.reminderMinutes !== undefined) {
        await scheduleReminderForCommitment({
          user: req.user,
          commitment,
          reminderMinutes: req.body.reminderMinutes,
        });
      }

      return res.status(200).json({
        status: 'success',
        data: { commitment },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function remove(req, res, next) {
    try {
      const commitment = await Commitment.findOneAndDelete({
        _id: req.params.id,
        userId: req.user._id,
      });

      if (!commitment) {
        throw new ApiError(404, 'Commitment not found');
      }

      await cancelRemindersForCommitment({
        userId: req.user._id,
        commitmentId: commitment._id,
      });

      return res.status(200).json({
        status: 'success',
        message: 'Commitment deleted successfully',
      });
    } catch (error) {
      return next(error);
    }
  }

  return {
    list,
    getById,
    create,
    update,
    remove,
  };
}
