import { ExternalLink, Phone, ShieldCheck } from 'lucide-react';
import { ELSEWHERE, SUPPORT } from '../data/support';
import { REGION_LABELS, type Region, type RegionSetting } from '../lib/region';
import { useStore } from '../store';

const REGIONS = Object.keys(REGION_LABELS) as Region[];

/** The account's region setting. The same control sits in Settings and above the services. */
export function RegionSelect() {
  const { settings, detectedRegion, updateSettings } = useStore();
  return (
    <select
      value={settings.region}
      onChange={(e) => updateSettings({ region: e.target.value as RegionSetting })}
      aria-label="Region"
      className="max-w-full rounded-xl border border-line bg-surface px-3 py-1.5 text-[15px]"
    >
      <option value="auto">Automatic ({REGION_LABELS[detectedRegion]})</option>
      {REGIONS.map((r) => (
        <option key={r} value={r}>
          {REGION_LABELS[r]}
        </option>
      ))}
    </select>
  );
}

/**
 * Real services outside the app, for the person's region. Plain links: nothing is
 * embedded, nothing from the chat goes with the click, and no referrer is sent, so
 * the other site is not told the person came from a mental health app.
 */
export function FindHelp() {
  const { region } = useStore();
  const local = region === 'OTHER' ? null : SUPPORT[region];

  return (
    <div className="text-left">
      <RegionSelect />

      <ul className="mt-3 space-y-2">
        {(local?.services ?? ELSEWHERE).map((s) => (
          <li key={s.url}>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="block rounded-xl border border-line bg-canvas px-3 py-2.5 transition-colors hover:bg-hover"
            >
              <span className="flex items-center gap-1.5 text-[15px] font-semibold">
                {s.name}
                <ExternalLink size={14} aria-hidden className="text-muted" />
                <span className="sr-only">(opens in a new tab)</span>
              </span>
              <span className="block text-[14px] leading-5 text-muted">{s.what}</span>
              <span className="mt-1 block text-[13px] font-medium text-brand-ink">{s.ages}</span>
            </a>
          </li>
        ))}
      </ul>

      {local && (
        <>
          <a
            href={local.register.url}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="mt-2 inline-flex items-start gap-1.5 text-[14px] font-medium text-brand-ink underline underline-offset-2 hover:no-underline"
          >
            <ShieldCheck size={15} aria-hidden className="mt-[3px] shrink-0" />
            {local.register.name}
          </a>

          <ul className="mt-3 space-y-1 border-t border-line pt-2.5">
            {local.helplines.map((h) => (
              <li key={h.number} className="flex items-start gap-2 text-[14px] leading-6">
                <Phone size={14} aria-hidden className="mt-[5px] shrink-0 text-muted" />
                <span>
                  {h.name}{' '}
                  <a href={`tel:${h.number.replace(/\s/g, '')}`} className="whitespace-nowrap font-semibold underline underline-offset-2">
                    {h.number}
                  </a>{' '}
                  <span className="text-muted">· {h.hours}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-2 text-[13px] leading-5 text-muted">
        These are independent services, not partners of Mentia AI. Nothing from your chat is sent to them.
      </p>
    </div>
  );
}
