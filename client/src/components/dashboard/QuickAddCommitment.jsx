import { ArrowUp, Loader2, Mic, SlidersHorizontal, Square } from 'lucide-react';
import { useRef, useState } from 'react';

const EXAMPLE_PROMPTS = [
  'Meeting with Rahul tomorrow at 11 AM',
  'Kal shaam 6 baje bijli ka bill bharna hai',
];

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

export function QuickAddCommitment({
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
    <>
      {/* Desktop / Inline Quick-Add Bar */}
      <section aria-label="Quick add commitment" className="hidden sm:block">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-xl border border-[#EAEAEA] bg-[#FFFFFF] p-2 transition-colors focus-within:border-[#5558C9]"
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
            className="flex-1 bg-transparent px-3 py-1.5 text-[14px] text-[#242424] placeholder:text-[#8C8C8C] focus:outline-none disabled:opacity-70"
          />

          <button
            type="button"
            onClick={toggleRecording}
            disabled={parsing}
            title={recording ? 'Stop recording' : 'Record voice commitment'}
            aria-label={recording ? 'Stop voice recording' : 'Start voice recording'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              recording
                ? 'bg-[#FEF2F2] text-[#C94A4A] animate-pulse'
                : 'text-[#6B6B6B] hover:bg-[#FAFAF8] hover:text-[#242424]'
            }`}
          >
            {recording ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onManual(text.trim())}
            disabled={recording || parsing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAEAEA] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-medium text-[#242424] transition-colors hover:bg-[#FAFAF8] disabled:opacity-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#6B6B6B]" />
            <span>Manual</span>
          </button>

          <button
            type="submit"
            disabled={parsing || recording}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5558C9] px-4 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#4649B0] disabled:opacity-60"
          >
            {parsing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{parsing ? 'Parsing...' : 'Review'}</span>
          </button>
        </form>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-[#8C8C8C]">Try:</span>
          {EXAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setText(prompt)}
              className="rounded-full border border-[#EAEAEA] bg-[#FAFAF8] px-3 py-1 text-[12px] text-[#5C5C5C] transition-colors hover:border-[#D4D4D0] hover:text-[#242424]"
            >
              &ldquo;{prompt}&rdquo;
            </button>
          ))}
        </div>
      </section>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#EAEAEA] bg-[#FFFFFF]/95 px-4 py-3 backdrop-blur-sm sm:hidden">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-xl border border-[#EAEAEA] bg-[#FAFAF8] px-3 py-1.5 focus-within:border-[#5558C9] focus-within:bg-[#FFFFFF]"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={recording || parsing}
            placeholder={recording ? 'Listening...' : 'What do you need to remember?'}
            aria-label="What do you need to remember?"
            className="flex-1 bg-transparent py-1 text-[14px] text-[#242424] placeholder:text-[#8C8C8C] focus:outline-none"
          />
          <button
            type="button"
            onClick={toggleRecording}
            disabled={parsing}
            aria-label={recording ? 'Stop voice recording' : 'Start voice recording'}
            className={`rounded-md p-1.5 ${
              recording ? 'bg-[#FEF2F2] text-[#C94A4A] animate-pulse' : 'text-[#6B6B6B]'
            }`}
          >
            {recording ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-4 w-4" />}
          </button>
          <button
            type="submit"
            disabled={parsing || recording}
            aria-label="Review commitment"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5558C9] text-white transition-colors hover:bg-[#4649B0] disabled:opacity-60"
          >
            {parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
          </button>
        </form>
      </div>
    </>
  );
}
