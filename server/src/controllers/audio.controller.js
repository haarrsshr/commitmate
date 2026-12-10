import Conversation from '../models/Conversation.js';
import { parseAudioWithGemini } from '../services/audio/speech.service.js';

const CONVERSATION_TTL_MS = 24 * 60 * 60 * 1000;

export function createAudioController(env, { fetchImpl = fetch } = {}) {
  async function parseAudio(req, res, next) {
    try {
      const { audioBase64, mimeType } = req.body;
      const timezone = req.user.timezone || 'Asia/Kolkata';

      const parsed = await parseAudioWithGemini({
        audioBase64,
        mimeType,
        timezone,
        now: new Date(),
        env,
        fetchImpl,
      });

      const conversation = await Conversation.create({
        userId: req.user._id,
        messages: [
          { role: 'user', content: parsed.transcript || '[Voice recording]' },
          { role: 'assistant', content: parsed.assistantReply },
        ],
        pendingCommitment: parsed,
        expiresAt: new Date(Date.now() + CONVERSATION_TTL_MS),
      });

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

  return { parseAudio };
}
