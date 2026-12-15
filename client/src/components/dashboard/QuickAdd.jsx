import { Keyboard, Loader2, Mic, Square } from 'lucide-react';
import { useRef, useState } from 'react';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function QuickAdd({
  onReview,
  onManual,
  onVoiceCapture,
  onVoiceError,
  parsing = false,
}) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  function handleSubmit(event) {
    event.preventDefault();
    if (parsing || recording) return;
    onReview(text.trim());
    setText('');
  }

  async function toggleRecording() {
    if (parsing) return;

    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onVoiceError?.('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const resolvedMime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        if (blob.size < 100) {
          onVoiceError?.('Recording was too short. Please try again.');
          return;
        }
        try {
          const audioBase64 = await blobToBase64(blob);
          await onVoiceCapture?.({ audioBase64, mimeType: resolvedMime });
        } catch (err) {
          onVoiceError?.(err.message || 'Could not process voice recording.');
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      onVoiceError?.('Microphone permission denied or unavailable.');
    }
  }

  return (
    <section aria-label="Quick add commitment">
      <form
        onSubmit={handleSubmit}
        className="flex items-center rounded-[5px] border border-[var(--line)] bg-[var(--surface)]/35 px-3 py-2 transition-colors duration-150 focus-within:border-[var(--accent)]"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={recording || parsing}
          placeholder={
            recording ? 'Listening... click stop when finished' : 'What do you need to remember?'
          }
          aria-label="What do you need to remember?"
          className="min-w-0 flex-1 bg-transparent px-2 py-1 text-[14.5px] text-[var(--ink)] placeholder:text-[var(--muted)]/85 focus:outline-none disabled:opacity-70"
        />

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={toggleRecording}
            disabled={parsing}
            title={recording ? 'Stop recording' : 'Voice input'}
            aria-label={recording ? 'Stop voice recording' : 'Start voice recording'}
            className={`flex h-8 w-9 items-center justify-center transition-colors ${
              recording
                ? 'text-[var(--accent)]'
                : 'text-[var(--ink)]/75 hover:text-[var(--ink)]'
            }`}
          >
            {recording ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Mic className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>

          <span className="mx-1 h-5 w-px bg-[var(--line)]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onManual(text.trim())}
            disabled={recording || parsing}
            title="Manual entry"
            aria-label="Manual entry"
            className="flex h-8 w-9 items-center justify-center text-[var(--ink)]/75 transition-colors hover:text-[var(--ink)] disabled:opacity-50"
          >
            <Keyboard className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <button
            type="submit"
            disabled={parsing || recording}
            className="ml-2 inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--accent)] px-5 py-1.5 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {parsing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{parsing ? 'Adding...' : 'Add'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
