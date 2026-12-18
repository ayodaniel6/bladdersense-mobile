import { guideSections, type GuideSection } from '@/content/guide';

import { api } from './api';
import { plainStorage } from './storage';

/*
 * Native port of the web app's src/utils/guideProgress.js — same keys,
 * same rules:
 *
 * The backend is the source of truth, so progress follows the reader to
 * any device. A copy is kept on this device so the dashboard shows
 * progress instantly. Parts opened while the API was unreachable are
 * queued as "pending" and uploaded on the next sync; otherwise the
 * server's list replaces the local copy, so a reset on one device sticks
 * everywhere.
 *
 * Difference from the web: AsyncStorage is asynchronous, so reads return
 * promises.
 */
const READ_KEY = 'bs_guide_read';
const PENDING_KEY = 'bs_guide_pending';
// Set once this device's pre-server progress has been uploaded
const MIGRATED_KEY = 'bs_guide_synced';

const knownIds = new Set(guideSections.map((section) => section.id));

async function loadIds(key: string): Promise<Set<string>> {
  try {
    const ids = JSON.parse((await plainStorage.get(key)) || '[]');
    return new Set(Array.isArray(ids) ? ids : []);
  } catch {
    return new Set();
  }
}

const saveIds = (key: string, ids: Iterable<string>) => plainStorage.set(key, JSON.stringify([...ids]));

const isMigrated = async () => (await plainStorage.get(MIGRATED_KEY)) === '1';
const setMigrated = () => plainStorage.set(MIGRATED_KEY, '1');

async function removePending(ids: string[]) {
  const pending = await loadIds(PENDING_KEY);
  ids.forEach((id) => pending.delete(id));
  await saveIds(PENDING_KEY, pending);
}

export const getReadSections = () => loadIds(READ_KEY);

export async function markSectionRead(id: string) {
  const read = await getReadSections();
  read.add(id);
  await saveIds(READ_KEY, read);

  const pending = await loadIds(PENDING_KEY);
  pending.add(id);
  await saveIds(PENDING_KEY, pending);

  api
    .addGuideProgress([id])
    .then(() => removePending([id]))
    .catch(() => {
      // Stays pending; the next dashboard sync uploads it.
    });
}

/*
 * Fetches the server's progress, adds anything this device still has to
 * upload, and returns the result. If the server can't be reached, the
 * local progress is returned unchanged.
 */
export async function syncGuideProgress(): Promise<Set<string>> {
  let remote: Set<string>;
  try {
    const data = await api.getGuideProgress();
    remote = new Set(data.readSections || []);
  } catch {
    return getReadSections();
  }

  // Before the first sync, everything read on this device is new to the server
  const toUpload = (await isMigrated()) ? await loadIds(PENDING_KEY) : await getReadSections();
  const missing = [...toUpload].filter((id) => !remote.has(id) && knownIds.has(id));

  const merged = new Set([...remote, ...missing]);
  await saveIds(READ_KEY, merged);

  if (missing.length === 0) {
    await saveIds(PENDING_KEY, []);
    await setMigrated();
  } else {
    api
      .addGuideProgress(missing)
      .then(async () => {
        await removePending(missing);
        await setMigrated();
      })
      .catch(async () => {
        await saveIds(PENDING_KEY, new Set([...(await loadIds(PENDING_KEY)), ...missing]));
      });
  }

  return merged;
}

/*
 * Clears all progress so the reader starts the guide afresh. Resolves once
 * the server has cleared it too (or failed to), so a part opened straight
 * afterwards is never wiped by a reset that arrives late.
 */
export async function resetGuideProgress() {
  await saveIds(READ_KEY, []);
  await saveIds(PENDING_KEY, []);
  await setMigrated();
  try {
    await api.resetGuideProgress();
  } catch {
    // Cleared on this device only; the next sync restores the server's list.
  }
}

/*
 * Native addition: on sign-out, forget this device's copy so the next
 * person to sign in on the same phone doesn't inherit (or upload) it.
 * Their progress is safe on the server.
 */
export async function clearLocalGuideProgress() {
  await Promise.all([plainStorage.remove(READ_KEY), plainStorage.remove(PENDING_KEY), plainStorage.remove(MIGRATED_KEY)]);
}

// The first part, in order, that has not been opened yet (null when all have).
export function nextUnreadSection(read: Set<string>): GuideSection | null {
  return guideSections.find((section) => !read.has(section.id)) || null;
}
