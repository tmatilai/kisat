// --- The followed lines' latest changes (docs/views.md, "Uusimmat") ---

import { allocKey, fieldResultText, verticalJumpRow } from './results.js';

// During a visit, a line that changed this recently is marked as new.
const LATEST_FRESH_MS = 5 * 60_000;
// A visit to Uusimmat ends after this long off screen. It must be longer than
// a refresh's interval, or each refresh would start a new visit.
const LATEST_VISIT_GAP_MS = 60_000;
// A meet day's snapshot is dropped this long after its last write.
const LATEST_TTL_MS = 2 * 24 * 60 * 60_000;
// A new vertical jump line lists this many of its bars, so that the series
// fits one line on a phone.
const LATEST_BARS = 4;

function latestLineKey(round, alloc) {
  return `${round?.Id}:${allocKey(alloc) ?? `x${alloc?.Id}`}`;
}

// Returns the part of a line that a render compares with the previous render
// (docs/views.md, "Uusimmat"), or '' before the line has a result.
function latestFingerprint(alloc, mark) {
  const attempts = (alloc?.Attempts || []).map((a) => `${a.Line1 ?? ''}/${a.Line2 ?? ''}`).join(',');
  const qual = `${alloc?.QRank ? 'Q' : ''}${alloc?.QResult ? 'q' : ''}`;
  return mark || attempts || qual ? [mark || '', attempts, qual].join('|') : '';
}

// Returns a meet day's snapshot updated with one render's lines. `modifiedAt`
// is the event document's `Last-Modified` in ms, or null. A change gets
// `modifiedAt` as its time, capped at `now` in case the device's clock is
// behind. The time is a guess, marked `approx`, on the day's first render and
// for a new line in an event not written since the previous render, such as an
// athlete just added to the Watch. A guess stored without a time takes the
// first `modifiedAt` that a later render brings. A line that this render
// missed keeps its entry, so a failed fetch doesn't make the line new again.
function updateLatest(prev, lines, now) {
  const before = prev?.lines || {};
  const savedAt = prev?.savedAt ?? null;
  const out = { ...before };
  for (const { key, fp, modifiedAt } of lines) {
    if (!fp) continue;
    const old = before[key];
    if (old?.fp === fp) {
      if (old.at == null && modifiedAt != null) out[key] = { ...old, at: modifiedAt };
      continue;
    }
    const unseenWrite = !old && modifiedAt != null && savedAt != null && modifiedAt <= savedAt;
    out[key] =
      savedAt == null || unseenWrite
        ? { fp, at: modifiedAt ?? null, approx: true }
        : { fp, at: Math.min(now, modifiedAt ?? now) };
  }
  return { savedAt: now, seenAt: prev?.seenAt ?? null, visit: prev?.visit ?? null, lines: out };
}

// `visit.since` is when the previous visit ended, and `visit.at` when this one
// began.
function markLatestSeen(snapshot, now) {
  const newVisit = snapshot.seenAt == null || now - snapshot.seenAt > LATEST_VISIT_GAP_MS;
  const visit = newVisit ? { since: snapshot.seenAt, at: now } : snapshot.visit;
  return { ...snapshot, seenAt: now, visit };
}

function latestFresh(entry, now, visit = null) {
  if (!entry || entry.approx || entry.at == null) return false;
  const unseen = visit?.since != null && entry.at > visit.since && entry.at <= visit.at;
  return unseen || now - entry.at < LATEST_FRESH_MS;
}

// `seenAt` is when Uusimmat was last on screen (trackLatest, app/meet.js).
function latestUnseen(snapshot) {
  const seenAt = snapshot?.seenAt ?? -Infinity;
  return Object.values(snapshot?.lines || {}).some((e) => !e.approx && e.at != null && e.at > seenAt);
}

// Returns the starts that have a snapshot entry, newest change first, each with
// `at`, the time of that change. `starts` is in the day's order.
function latestStarts(starts, snapshot) {
  const lines = snapshot?.lines || {};
  return starts
    .map((start, i) => {
      const times = start.items.filter((x) => lines[x.key]).map((x) => lines[x.key].at);
      const known = times.filter((t) => t != null);
      return { start, i, listed: times.length > 0, at: known.length ? Math.max(...known) : null };
    })
    .filter((x) => x.listed)
    .sort((a, b) => {
      if (a.at == null || b.at == null) return a.at == null && b.at == null ? b.i - a.i : a.at == null ? 1 : -1;
      return b.at - a.at || a.i - b.i;
    })
    .map(({ start, at }) => ({ ...start, at }));
}

// Returns how long ago a change was, in Finnish, such as "5 min sitten".
function latestAge(at, now) {
  const min = Math.floor(Math.max(0, now - at) / 60_000);
  if (min < 1) return 'juuri nyt';
  return min < 60 ? `${min} min sitten` : `${Math.floor(min / 60)} t sitten`;
}

// Returns a field line's series, oldest first: each attempt with its number,
// or each of a vertical jump's last bars with its height. A track line has
// none, as its Attempts[] holds only the result (demoRunner, demo.js). Nor
// does a line that did not start, whose mark already says DNS.
function latestAttempts(alloc, data, round) {
  if (data?.EventCategory !== 'Field') return [];
  const vertical = data.EventSubCategory === 'VerticalJump';
  if (fieldResultText(alloc, round, vertical) === 'DNS') return [];
  if (vertical) {
    return [...verticalJumpRow(alloc)]
      .sort(([a], [b]) => a - b)
      .slice(-LATEST_BARS)
      .map(([cm, pattern]) => ({ label: (cm / 100).toFixed(2), pattern }));
  }
  return (alloc?.Attempts || []).map((att, i) => ({ label: String(i + 1), att })).filter((x) => x.att?.Line1);
}

function putLatest(store, dayKey, snapshot, now) {
  const kept = Object.entries(store && typeof store === 'object' ? store : {}).filter(
    ([, s]) => now - (s?.savedAt ?? 0) < LATEST_TTL_MS,
  );
  return Object.fromEntries([...kept, [dayKey, snapshot]]);
}

export {
  LATEST_FRESH_MS,
  LATEST_TTL_MS,
  latestAge,
  latestAttempts,
  latestFingerprint,
  latestFresh,
  latestLineKey,
  latestStarts,
  latestUnseen,
  markLatestSeen,
  putLatest,
  updateLatest,
};
