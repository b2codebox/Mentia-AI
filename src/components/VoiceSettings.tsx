import { useEffect, useState } from 'react';
import { Switch } from './Switch';
import { AudioLines } from 'lucide-react';
import { useStore } from '../store';
import { isProxyVoice, lastModel, listVoices, synthesize, voiceReady, type Voice } from '../lib/elevenlabs';
import { cx } from '../lib/utils';

export function VoicePanel() {
  const { settings, updateSettings, showToast } = useStore();
  const voice = settings.voice;
  const setVoice = (patch: Partial<typeof voice>) => updateSettings({ voice: { ...voice, ...patch } });
  const [showKey, setShowKey] = useState(false);
  const [test, setTest] = useState<{ state: 'idle' | 'running' | 'ok' | 'fail'; detail?: string }>({ state: 'idle' });

  const [voices, setVoices] = useState<Voice[]>([]);

  const ready = voiceReady(voice);
  useEffect(() => {
    setVoices([]);
    if (!ready) return;
    const ctrl = new AbortController();
    listVoices(voice, ctrl.signal)
      // Female voices first.
      .then((all) => setVoices([...all].sort((a, b) => Number(b.gender === 'female') - Number(a.gender === 'female'))))
      // Without the list (no permission, offline) the ID box below still works.
      .catch(() => {});
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, voice.apiKey]);

  const runTest = async () => {
    setTest({ state: 'running' });
    const ctrl = new AbortController();
    const guard = window.setTimeout(() => ctrl.abort(), 15000);
    try {
      const blob = await synthesize(voice, 'Hi, I’m really glad you’re here. Take your time, we can talk about whatever is on your mind.', ctrl.signal);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      await audio.play();
      setTest({ state: 'ok', detail: lastModel() });
    } catch (err) {
      setTest({ state: 'fail', detail: ctrl.signal.aborted ? 'ElevenLabs took too long to answer.' : err instanceof Error ? err.message : 'Unknown error' });
    } finally {
      window.clearTimeout(guard);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 border-b border-line py-4">
        <AudioLines size={18} className="shrink-0 text-muted" aria-hidden />
        <div>
          <p className="text-[16px]">Live voice (ElevenLabs)</p>
          <p className="text-[14px] text-muted">
            Talk with voice mode and hear replies spoken. Off, voice mode is simulated and the microphone is never used.
          </p>
          <p className="mt-1 text-[14px] text-muted">
            When on, recordings of your speech and the text of replies are sent to ElevenLabs under its own retention terms.
            With an agent ID, ElevenLabs runs the whole call and keeps its own record of it.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-b border-line py-4">
        <div>
          <p className="text-[16px]">Use live voice</p>
          <p className="text-[14px] text-muted">{voiceReady(voice) ? 'Enabled' : voice.enabled ? 'Add a key to start' : 'Off — simulated'}</p>
        </div>
        <Switch size="md" tone="brand" on={voice.enabled} onChange={(enabled) => setVoice({ enabled })} label="Use live voice" />
      </div>

      <div className="space-y-4 py-4">
        <div>
          <label htmlFor="voice-key" className="text-[15px] font-medium">
            ElevenLabs API key
          </label>
          {isProxyVoice(voice) && (
            <p className="mt-1 text-[14px] text-muted" role="status">
              Live voice is served by this deployment. No key is stored in your browser — type a key only to use a
              different account instead.
            </p>
          )}
          <div className="mt-2 flex gap-2">
            <input
              id="voice-key"
              type={showKey ? 'text' : 'password'}
              value={isProxyVoice(voice) ? '' : voice.apiKey}
              onChange={(e) => setVoice({ apiKey: e.target.value, enabled: true })}
              placeholder="sk_…"
              spellCheck={false}
              autoComplete="off"
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-[14px] outline-none focus:border-brand"
            />
            <button type="button" className="pill-btn shrink-0" onClick={() => setShowKey((v) => !v)} aria-pressed={showKey}>
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-track p-1" role="group" aria-label="How long to keep the ElevenLabs key">
              {[
                { on: false, label: 'This session only' },
                { on: true, label: 'Remember on device' },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={voice.remember === opt.on}
                  onClick={() => setVoice({ remember: opt.on })}
                  className={cx('rounded-full px-3 py-1 text-[13px] font-medium', voice.remember === opt.on ? 'bg-surface shadow-card' : 'text-muted hover:text-ink')}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {voice.apiKey && !isProxyVoice(voice) && (
              <button
                type="button"
                className="pill-btn py-1 text-[13px]"
                onClick={() => {
                  setVoice({ apiKey: '', enabled: false });
                  showToast('Key cleared from this device');
                }}
              >
                Clear key
              </button>
            )}
          </div>
          <p className="mt-2 text-[14px] text-muted">
            {isProxyVoice(voice)
              ? 'Voice goes through this site’s server, which holds the key.'
              : 'Sent only to ElevenLabs. Use a key with a credit limit.'}
          </p>
        </div>

        <div>
          <label htmlFor="agent-id" className="text-[15px] font-medium">
            Agent ID (optional)
          </label>
          <input
            id="agent-id"
            value={voice.agentId}
            onChange={(e) => setVoice({ agentId: e.target.value })}
            placeholder="agent_…"
            spellCheck={false}
            autoComplete="off"
            className="mt-2 w-full rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-[14px] outline-none focus:border-brand"
          />
          <p className="mt-2 text-[14px] text-muted">
            Set, voice mode is a live call with your ElevenLabs agent, using the voice and instructions set there.
          </p>
        </div>

        <div>
          <label htmlFor="voice-id" className="text-[15px] font-medium">
            {voices.length ? 'Voice' : 'Voice ID (optional)'}
          </label>
          {voices.length ? (
            <select
              id="voice-id"
              value={voice.voiceId}
              onChange={(e) => setVoice({ voiceId: e.target.value })}
              className="mt-2 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[15px] outline-none focus:border-brand"
            >
              <option value="">Automatic (calm female voice)</option>
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                  {v.gender ? ` (${v.gender})` : ''}
                </option>
              ))}
            </select>
          ) : (
          <input
            id="voice-id"
            value={voice.voiceId}
            onChange={(e) => setVoice({ voiceId: e.target.value })}
            placeholder="Blank = a calm female voice from your account"
            spellCheck={false}
            autoComplete="off"
            className="mt-2 w-full rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-[14px] outline-none focus:border-brand"
          />
          )}
        </div>

        <button type="button" className="pill-btn" onClick={runTest} disabled={!voiceReady(voice) || test.state === 'running'}>
          {test.state === 'running' ? 'Testing…' : 'Test voice'}
        </button>

        <div aria-live="polite" className="min-h-[40px] text-[14px]">
          {test.state === 'ok' && <p className="rounded-xl bg-chart-green/15 px-3 py-2">Connected. You should hear a short greeting. Model: {test.detail}</p>}
          {test.state === 'fail' && <p className="rounded-xl bg-danger/10 px-3 py-2 text-danger">{test.detail}</p>}
          {test.state === 'idle' && <p className="text-muted">Not tested yet.</p>}
        </div>
      </div>
    </div>
  );
}
