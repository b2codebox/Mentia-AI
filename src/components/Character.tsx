import type { RoleId } from '../data/support';
import { cx } from '../lib/utils';

/**
 * Example portraits, one per role: public/avatars/<role id>.jpg. They stand for a
 * role, not a person, so they get no name and stay under "Example profiles".
 */
export function Character({ role, className }: { role: RoleId; className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}avatars/${role}.jpg`} alt="" className={cx('object-cover', className)} />;
}
