import Conversation from '../models/Conversation.js';
import { parseCommitmentWithGemini } from '../services/ai/gemini.service.js';

const CONVERSATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function createAiController(env, { fetchImpl = fetch } = {}) {
  async function parseText(req, res, next) {
    try {
      const { text, conversationId } = req.body;
      const timezone = req.user.timezone || 'Asia/Kolkata';

      const parsed = await parseCommitmentWithGemini({
        text,
        timezone,
        now: new Date(),
        env,
        fetchImpl,
      });

      const expiresAt = new Date(Date.now() + CONVERSATION_TTL_MS);

      let conversation = null;
      if (conversationId) {
        conversation = await Conversation.findOne({
          _id: conversationId,
          userId: req.user._id,
        });
      }

      if (!conversation) {
        conversation = new Conversation({
          userId: req.user._id,
          messages: [],
          expiresAt,
        });
      }

      conversation.messages.push(
        { role: 'user', content: text },
        { role: 'assistant', content: parsed.assistantReply }
      );
      conversation.pendingCommitment = parsed;
      conversation.expiresAt = expiresAt;

      await conversation.save();

      return res.status(200).json({
        status: 'success',
        data: {
          conversationId: conversation._id.toString(),
          parsed,
        },
      });
    } catch (error) {
      return next(error);
    }
  }

  return { parseText };
}
