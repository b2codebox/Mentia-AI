import { useState } from 'react';
import { Database, Moon, Presentation, Settings as Cog, SlidersHorizontal, Sun, Trash2 } from 'lucide-react';
import { ACCOUNT } from '../config';
import { useStore, type SettingsTab } from '../store';
import { cx } from '../lib/utils';
import { Modal } from './Modal';

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof Cog }> = [
  { id: 'general', label: 'General', icon: Cog },
  { id: 'personalization', label: 'Personalization', icon: SlidersHorizontal },
  { id: 'data', label: 'Data controls', icon: Database },
];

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

export function SettingsModal() {
  const { settingsTab, openSettings, settings, updateSettings, clearChats, chats, setDemoOpen } = useStore();
  const [confirming, setConfirming] = useState(false);
  const tab = settingsTab ?? 'general';
  const close = () => {
    setConfirming(false);
    openSettings(null);
  };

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
              <Row label="Signed in as" hint={`${ACCOUNT.email} · ${ACCOUNT.plan} plan`}>
                <span className="text-[16px] font-medium">{ACCOUNT.name}</span>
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

          {tab === 'data' && (
            <>
              <Row label="Chat history" hint={`${chats.filter((c) => !c.temporary).length} chats saved on this device`}>
                {confirming ? (
                  <div className="flex flex-wrap items-center gap-2" role="alertdialog" aria-label="Confirm clearing chats">
                    <span className="text-[15px]">Delete all chats?</span>
                    <button type="button" className="pill-btn" onClick={() => setConfirming(false)} autoFocus>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-[15px] font-medium text-white hover:bg-red-700"
                      onClick={() => {
                        clearChats();
                        setConfirming(false);
                      }}
                    >
                      <Trash2 size={16} aria-hidden /> Delete all
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-full border border-red-300 px-4 py-2 text-[15px] font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
                    onClick={() => setConfirming(true)}
                  >
                    <Trash2 size={16} aria-hidden /> Clear all chats
                  </button>
                )}
              </Row>
              <Row label="Where is my data?" hint="Chats, mood check-ins and settings are stored only in this browser (localStorage). Nothing is sent to a server.">
                <span />
              </Row>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
