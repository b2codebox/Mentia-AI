import { cx } from '../lib/utils';
import { playUiSound } from '../lib/uiSound';

interface Props {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
  size?: 'sm' | 'md';
  /** Track colour when on. Default is the ink track (settings); voice/AI use brand. */
  tone?: 'ink' | 'brand';
}

/** One switch everywhere, so motion stays consistent: the knob stretches
 *  along its travel and squashes as it lands (`.knob` in index.css), with
 *  no bounce on the track itself. Geometry is fixed so the knob never jumps. */
export function Switch({ on, onChange, label, size = 'sm', tone = 'ink' }: Props) {
  const md = size === 'md';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={label}
      onClick={() => { playUiSound('toggle'); onChange(!on); }}
      className={cx(
        'no-press relative inline-flex shrink-0 items-center rounded-full transition-colors duration-150 ease-move',
        md ? 'h-7 w-12' : 'mt-0.5 h-6 w-11 border',
        on
          ? tone === 'brand'
            ? 'border-transparent bg-brand'
            : 'border-transparent bg-ink'
          : md
            ? 'bg-track'
            : 'border-line bg-hover',
      )}
    >
      <span
        aria-hidden
        data-on={on}
        className="knob inline-block rounded-full bg-surface shadow-sm dark:bg-white"
        style={
          md
            ? {
                height: 20,
                width: 20,
                transform: on ? 'translateX(24px)' : 'translateX(4px)',
              }
            : {
                height: 18,
                width: 18,
                transform: on ? 'translateX(22px)' : 'translateX(3px)',
              }
        }
      />
    </button>
  );
}
