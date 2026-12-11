import { useState } from 'react';
import { AudioLines, Database, Moon, Presentation, PlugZap, Settings as Cog, SlidersHorizontal, Sun, Trash2 } from 'lucide-react';
import { ACCOUNT, planName } from '../config';
import { useStore, type SettingsTab } from '../store';
import { AI_PRESETS, aiReady, streamChat } from '../lib/qwen';
import { voiceReady } from '../lib/elevenlabs';
import { cx } from '../lib/utils';
import { Modal } from './Modal';
import { VoicePanel } from './VoiceSettings';
import { RegionSelect } from './FindHelp';

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof Cog }> = [
  { id: 'general', label: 'General', icon: Cog },
  { id: 'personalization', label: 'Personalization', icon: SlidersHorizontal },
  { id: 'ai', label: 'AI backend', icon: PlugZap },
  { id: 'voice', label: 'Voice', icon: AudioLines },
  { id: 'data', label: 'Data controls', icon: Database },
];

const GEMINI_HOSTS = ['generativelanguage.googleapis.com'];

const LANGUAGES = ['English', 'Română', 'Español', 'Français', 'Deutsch', 'Italiano'];

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-b border-line py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[16px]">{label}</p>
        {hint && <p className="text-[14px] text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function AIPanel() {
  const { settings, updateSettings, showToast } = useStore();
  const ai = settings.ai;
  const setAi = (patch: Partial<typeof ai>) => updateSettings({ ai: { ...ai, ...patch } });
  const [showKey, setShowKey] = useState(false);
  const [test, setTest] = useState<{ state: 'idle' | 'running' | 'ok' | 'fail'; detail?: string }>({ state: 'idle' });

  const runTest = async () => {
    setTest({ state: 'running' });
    const ctrl = new AbortController();
    const guard = window.setTimeout(() => ctrl.abort(), 15000);
    try {
      let out = '';
      const text = await streamChat(ai, [{ role: 'user', content: 'Reply with the single word: ready' }], (t) => {
        out += t;
      }, ctrl.signal);
      window.clearTimeout(guard);
      setTest({ state: 'ok', detail: text.trim().slice(0, 80) || out.slice(0, 80) });
    } catch (err) {
      window.clearTimeout(guard);
      setTest({ state: 'fail', detail: err instanceof Error ? err.message : 'Unknown error' });
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 border-b border-line py-4">
        <PlugZap size={18} className="text-muted" aria-hidden />
        <div>
          <p className="text-[16px]">Live model</p>
          <p className="text-[14px] text-muted">
            Stream real replies from any OpenAI-compatible endpoint. Off, the app uses its built-in demo reply styles — canned text, not a model.
          </p>
          <p className="mt-1 text-[14px] text-muted">
            Gemini is the default because of its free tier; Qwen, OpenRouter and local models work through the same client.
          </p>
        </div>
      </div>

      <Row
        label="Use a live model"
        hint={
          aiReady(ai)
            ? `Enabled — replies come from ${ai.model || 'your endpoint'} · key held ${ai.remember ? 'on this device' : 'for this session'}`
            : 'Off — canned demo replies'
        }
      >
        <button
          type="button"
          role="switch"
          aria-checked={ai.enabled}
          aria-label="Use a live model"
          onClick={() => setAi({ enabled: !ai.enabled })}
          className={cx(
            'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors',
            ai.enabled ? 'bg-brand' : 'bg-track',
          )}
        >
          <span
            className={cx(
              'inline-block h-5 w-5 rounded-full bg-white shadow-card transition-transform',
              ai.enabled ? 'translate-x-6' : 'translate-x-1',
            )}
          />
        </button>
      </Row>

      <div className="space-y-4 py-4">
        <div>
          <p className="text-[15px] font-medium">Preset</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {AI_PRESETS.map((p) => {
              const active = ai.baseUrl === p.baseUrl;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setAi({ baseUrl: p.baseUrl, model: p.model })}
                  aria-pressed={active}
                  className={cx(
                    'rounded-full border px-3 py-1.5 text-[14px]',
                    active ? 'border-brand bg-brand/10 text-brand-ink' : 'border-line text-muted hover:bg-hover hover:text-ink',
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="ai-base" className="text-[15px] font-medium">
            Base URL
          </label>
          <input
            id="ai-base"
            value={ai.baseUrl}
            onChange={(e) => setAi({ baseUrl: e.target.value, enabled: true })}
            spellCheck={false}
            autoComplete="off"
            className="mt-2 w-full rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-[14px] outline-none focus:border-brand"
          />
        </div>

        <div>
          <label htmlFor="ai-model" className="text-[15px] font-medium">
            Model
          </label>
          <input
            id="ai-model"
            value={ai.model}
            onChange={(e) => setAi({ model: e.target.value, enabled: true })}
            list="ai-model-options"
            spellCheck={false}
            autoComplete="off"
            className="mt-2 w-full rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-[14px] outline-none focus:border-brand"
          />
          <datalist id="ai-model-options">
            <option value="gemini-3.5-flash-lite" />
            <option value="gemini-3.5-flash" />
            <option value="gemini-2.5-flash" />
            <option value="gemini-2.5-flash-lite" />
            <option value="gemini-2.0-flash" />
            <option value="qwen-flash" />
            <option value="qwen-plus" />
          </datalist>
          {GEMINI_HOSTS.some((h) => ai.baseUrl.includes(h)) && (
            <p className="mt-1 text-[14px] text-muted">
              Google retires model names regularly. If one is rejected, pick another from this list — the error message
              usually names the replacement.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="ai-key" className="text-[15px] font-medium">
            API key
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="ai-key"
              type={showKey ? 'text' : 'password'}
              value={ai.apiKey}
              onChange={(e) => setAi({ apiKey: e.target.value, enabled: true })}
              placeholder="sk-…"
              spellCheck={false}
              autoComplete="off"
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-[14px] outline-none focus:border-brand"
            />
            <button type="button" className="pill-btn shrink-0" onClick={() => setShowKey((v) => !v)} aria-pressed={showKey}>
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-track p-1" role="group" aria-label="How long to keep the key">
              {[
                { on: false, label: 'This session only' },
                { on: true, label: 'Remember on device' },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={ai.remember === opt.on}
                  onClick={() => setAi({ remember: opt.on })}
                  className={cx(
                    'rounded-full px-3 py-1 text-[13px] font-medium',
                    ai.remember === opt.on ? 'bg-surface shadow-card' : 'text-muted hover:text-ink',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {ai.apiKey && (
              <button
                type="button"
                className="pill-btn py-1 text-[13px]"
                onClick={() => {
                  setAi({ apiKey: '', enabled: false });
                  showToast('Key cleared from this device');
                }}
              >
                Clear key
              </button>
            )}
          </div>
          <p className="mt-2 text-[14px] text-muted">
            {ai.remember
              ? 'Saved in this browser so a reload keeps the live model. “Delete everything” wipes it.'
              : 'Held in memory for this tab only and forgotten when it closes — the right choice for a demo on a shared computer.'}{' '}
            Either way it is sent only to the endpoint above.
          </p>
        </div>

        <div className="border-t border-line pt-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[15px] font-medium">Send a reasoning parameter with Think</p>
              <p className="mt-1 text-[14px] leading-5 text-muted">
                Think always adds planning instructions to the prompt, which works with every endpoint. This extra
                setting also sends <span className="font-mono text-[13px]">reasoning_effort</span> and raises the token
                budget — only enable it if your provider accepts that field, or a strict gateway may reject the
                request.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={ai.reasoning}
              aria-label="Send reasoning parameter when Think is on"
              onClick={() => setAi({ reasoning: !ai.reasoning })}
              className={cx(
                'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
                ai.reasoning ? 'border-transparent bg-ink' : 'border-line bg-hover',
              )}
            >
              <span
                aria-hidden
                className={cx('inline-block h-4.5 w-4.5 rounded-full bg-surface shadow-sm transition-transform', ai.reasoning ? 'translate-x-[22px]' : 'translate-x-[3px]')}
                style={{ height: 18, width: 18 }}
              />
            </button>
          </div>
          {ai.reasoning && (
            <p className="mt-2 text-[13px] text-muted">
              With Think on, the request adds <span className="font-mono">reasoning_effort: low</span>, allows 800
              tokens instead of 400, and waits up to 45 seconds instead of 20.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="pill-btn" onClick={runTest} disabled={!aiReady(ai) || test.state === 'running'}>
            {test.state === 'running' ? 'Testing…' : 'Test connection'}
          </button>
          <button
            type="button"
            className="pill-btn"
            onClick={() => {
              setAi({ enabled: false });
              showToast('Live model off — demo replies restored');
            }}
            disabled={!ai.enabled}
          >
            Turn off
          </button>
        </div>

        <div aria-live="polite" className="min-h-[40px] text-[14px]">
          {test.state === 'ok' && (
            <p className="rounded-xl bg-chart-green/15 px-3 py-2">
              Connected. The model replied: <span className="font-medium">“{test.detail}”</span>
            </p>
          )}
          {test.state === 'fail' && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-red-700 dark:bg-red-950 dark:text-red-300">
              {test.detail}
            </p>
          )}
          {test.state === 'idle' && <p className="text-muted">Not tested yet.</p>}
        </div>
      </div>
    </div>
  );
}

function DataPanel() {
  const { chats, moods, settings, clearChats, deleteEverything, temporary } = useStore();
  const live = aiReady(settings.ai);
  const agentNote = settings.voice.agentId.trim() ? ' ElevenLabs keeps its own record of each voice call.' : '';
  const voiceNote = voiceReady(settings.voice) ? ' In voice mode, your speech and the spoken replies also go to ElevenLabs.' + agentNote : '';
  const [confirmChats, setConfirmChats] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const savedChats = chats.filter((c) => !c.temporary).length;

  const MODES = [
    {
      name: 'Temporary',
      on: temporary,
      body: 'Not stored at all: no history, not in Recent chats, gone when the tab closes.',
      note: (live ? 'Your messages still go to the model you configured.' : voiceNote ? 'Typed messages stay on this device.' : 'No chat text leaves this device.') + voiceNote,
    },
    {
      name: 'On this device',
      on: !temporary,
      body: 'Chats and check-ins stay in this browser. Newest 50 chats, 30 days, then dropped.',
      note: (live ? 'Each message is also sent to the model you configured.' : voiceNote ? 'Typed messages are not sent to a server.' : 'No chat text is sent to a server.') + voiceNote,
    },
    {
      name: 'Hosted account',
      on: false,
      body: 'Not built in this prototype. Would need sign-in, a retention schedule and server-side deletion.',
      note: 'Out of scope here.',
    },
  ];

  return (
    <div>
      <div className="border-b border-line py-4">
        <p className="text-[16px]">Where chats live</p>
        <p className="text-[14px] text-muted">Three modes, three different promises. The app never mixes them.</p>
        <ul className="mt-3 space-y-2">
          {MODES.map((m) => (
            <li
              key={m.name}
              className={cx(
                'rounded-xl border px-3 py-2.5',
                m.on ? 'border-chart-green/60 bg-chart-green/10' : 'border-line',
              )}
            >
              <div className="flex flex-wrap items-center gap-x-2">
                <span className="text-[15px] font-medium">{m.name}</span>
                {m.on ? (
                  <span className="rounded-full bg-chart-green/25 px-2 py-0.5 text-[12px] font-medium">In use</span>
                ) : (
                  <span className="rounded-full bg-track px-2 py-0.5 text-[12px] text-muted">Inactive</span>
                )}
              </div>
              <p className="mt-1 text-[14px] text-muted">{m.body}</p>
              <p className="text-[14px] text-muted">{m.note}</p>
            </li>
          ))}
        </ul>
      </div>

      <Row
        label="On-device history"
        hint={`${savedChats} ${savedChats === 1 ? 'chat' : 'chats'} · ${moods.length} mood ${
          moods.length === 1 ? 'check-in' : 'check-ins'
        } · oldest kept 30 days, newest 50`}
      >
        {confirmChats ? (
          <div className="flex flex-wrap items-center gap-2" role="alertdialog" aria-label="Confirm clearing history">
            <span className="text-[15px]">Delete chat history and mood check-ins?</span>
            <button type="button" className="pill-btn" onClick={() => setConfirmChats(false)} autoFocus>
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-[15px] font-medium text-white hover:bg-red-700"
              onClick={() => {
                clearChats();
                setConfirmChats(false);
              }}
            >
              <Trash2 size={16} aria-hidden /> Delete
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full border border-red-300 px-4 py-2 text-[15px] font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
            onClick={() => setConfirmChats(true)}
          >
            <Trash2 size={16} aria-hidden /> Clear history
          </button>
        )}
      </Row>

      <Row label="Delete everything" hint="Chats, check-ins, projects, settings and API keys. No undo.">
        {confirmAll ? (
          <div className="flex flex-wrap items-center gap-2" role="alertdialog" aria-label="Confirm deleting all local data">
            <span className="text-[15px]">Delete all local data?</span>
            <button type="button" className="pill-btn" onClick={() => setConfirmAll(false)} autoFocus>
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-[15px] font-medium text-white hover:bg-red-700"
              onClick={() => {
                deleteEverything();
                setConfirmAll(false);
              }}
            >
              <Trash2 size={16} aria-hidden /> Delete everything
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full border border-red-300 px-4 py-2 text-[15px] font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
            onClick={() => setConfirmAll(true)}
          >
            <Trash2 size={16} aria-hidden /> Delete everything
          </button>
        )}
      </Row>

      <Row
        label="Where is my data?"
        hint={
          (live
            ? 'Chats, check-ins and settings live in this browser only. Because the live model is on, the messages you send also go to the endpoint you configured, under its own retention terms.'
            : voiceNote
              ? 'Chats, check-ins and settings are saved in this browser only (localStorage). Typed messages are not sent to a server.'
              : 'Chats, check-ins and settings live in this browser only (localStorage). None of it is sent to a server, and no account exists to tie it to.') +
          voiceNote +
          (settings.region === 'auto' ? ' To find your region, your IP address is sent to api.country.is. Pick a region under General to stop this.' : '')
        }
      >
        <span />
      </Row>
    </div>
  );
}

export function SettingsModal() {
  const { settingsTab, openSettings, settings, updateSettings, setDemoOpen, setPlansOpen } = useStore();
  const tab = settingsTab ?? 'general';
  const close = () => openSettings(null);

  return (
    <Modal open={settingsTab !== null} onClose={close} title="Settings" className="sm:max-w-[720px]">
      <div className="flex flex-col sm:min-h-[420px] sm:flex-row">
        <div role="tablist" aria-label="Settings sections" aria-orientation="vertical" className="flex shrink-0 gap-1 overflow-x-auto px-3 pb-2 pt-2 sm:w-[200px] sm:flex-col sm:px-3 sm:pt-3">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={tab === id}
              aria-controls={`settings-${id}`}
              onClick={() => openSettings(id)}
              className={cx('nav-row shrink-0 whitespace-nowrap text-[15px] sm:text-[16px]', tab === id && 'bg-active')}
            >
              <Icon size={18} aria-hidden /> {label}
            </button>
          ))}
        </div>

        <div id={`settings-${tab}`} role="tabpanel" className="scroll-thin max-h-[60dvh] min-w-0 flex-1 overflow-y-auto px-5 pb-6 sm:max-h-[520px] sm:pl-2">
          {tab === 'general' && (
            <>
              <Row label="Theme" hint="Light is the default">
                <div className="inline-flex rounded-full bg-track p-1" role="group" aria-label="Theme">
                  {(['light', 'dark'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={settings.theme === t}
                      onClick={() => updateSettings({ theme: t })}
                      className={cx(
                        'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[15px] capitalize',
                        settings.theme === t ? 'bg-surface font-medium shadow-card' : 'text-muted',
                      )}
                    >
                      {t === 'light' ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />} {t}
                    </button>
                  ))}
                </div>
              </Row>
              <Row label="Language">
                <select
                  value={settings.language}
                  onChange={(e) => updateSettings({ language: e.target.value })}
                  aria-label="Language"
                  className="rounded-xl border border-line bg-surface px-3 py-2 text-[16px]"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </Row>
              <Row label="Region" hint="Sets the help numbers and services you see. Automatic sends your IP address to api.country.is.">
                <RegionSelect />
              </Row>
              <Row label="Signed in as" hint={ACCOUNT.email}>
                <span className="text-[16px] font-medium">{ACCOUNT.name}</span>
              </Row>
              <Row label="Plan" hint={`You are on ${planName(settings.plan)}.`}>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => {
                    close();
                    setPlansOpen(true);
                  }}
                >
                  See plans
                </button>
              </Row>
              <Row label="Demo guide" hint="5 suggested steps for presenting Mentia AI. Shortcut: ?">
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => {
                    close();
                    setDemoOpen(true);
                  }}
                >
                  <Presentation size={17} aria-hidden /> Open demo guide
                </button>
              </Row>
            </>
          )}

          {tab === 'personalization' && (
            <div className="space-y-5 pt-4">
              <div>
                <label htmlFor="about-you" className="text-[16px]">
                  What should Mentia AI know about you?
                </label>
                <textarea
                  id="about-you"
                  value={settings.aboutYou}
                  onChange={(e) => updateSettings({ aboutYou: e.target.value })}
                  rows={3}
                  placeholder="e.g. I teach Year 9 science and often feel stretched during exam season."
                  className="mt-2 w-full resize-none rounded-xl border border-line bg-canvas p-3 text-[16px] outline-none focus:border-brand"
                />
              </div>
              <div>
                <label htmlFor="custom-instructions" className="text-[16px]">
                  Custom instructions
                </label>
                <textarea
                  id="custom-instructions"
                  value={settings.customInstructions}
                  onChange={(e) => updateSettings({ customInstructions: e.target.value })}
                  rows={4}
                  placeholder="e.g. Keep answers short, warm and practical. Suggest one small next step."
                  className="mt-2 w-full resize-none rounded-xl border border-line bg-canvas p-3 text-[16px] outline-none focus:border-brand"
                />
                <p className="mt-1 text-[14px] text-muted">Saved on this device. In this prototype it does not change the canned replies.</p>
              </div>
            </div>
          )}

          {tab === 'ai' && <AIPanel />}

          {tab === 'voice' && <VoicePanel />}

          {tab === 'data' && <DataPanel />}
        </div>
      </div>
    </Modal>
  );
}
