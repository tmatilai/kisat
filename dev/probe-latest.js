// Checks Uusimmat (docs/views.md, "Uusimmat"). The demo never changes, so the
// probe edits the stored snapshot. The Watch follows the demo's club, whose
// athletes have marks.
//   dev/probe.html?probe=probe-latest
export default async function probe({ D, W, log, ok, appJs, demoJs, settle, back }) {
  for (const k of ['kisatCompView', 'kisatLatest']) W.localStorage.removeItem(k);
  // 23:00 is after every demo start, so every document with a mark has a
  // Last-Modified (demoModifiedAt, demo.js).
  const late = new W.Date();
  late.setHours(23, 0, 0, 0);
  const realNow = W.Date.now;
  W.Date.now = () => late.getTime();
  const realFetchJson = appJs.fetchJson;
  appJs.setFetchJson(async (url, opts) =>
    url === '/api/watch/wlatest'
      ? { label: 'Uusimmat', entries: [{ type: 'club', id: '1', name: 'Demon Urheilijat', enabled: true }] }
      : realFetchJson(url, opts),
  );
  const segBtn = (label) =>
    [...D.querySelectorAll('.filter-bar .seg-btn')].find((b) => b.firstChild?.textContent === label);
  const press = async (label) => {
    segBtn(label).click();
    await settle();
  };
  const stored = () => JSON.parse(W.localStorage.getItem('kisatLatest') || '{}');

  appJs.setActiveFollow('wlatest');
  appJs.navigate('/c/demo');
  await settle();

  // --- The first render guesses every time ---
  // The demo is dated today (demo.js).
  ok('the day list offers Uusimmat today', !!segBtn('Uusimmat'));
  const [dayKey] = Object.keys(stored());
  const keys = Object.keys(stored()[dayKey]?.lines || {});
  ok('the first render stored a snapshot', dayKey?.startsWith('demo:') && keys.length > 2);
  ok(
    'every line of it a guess',
    keys.every((k) => stored()[dayKey].lines[k].approx),
  );
  ok('a guess lights no dot', !D.querySelector('.seg-dot'));

  // --- A change found in Seuratut ---
  // A round of two followed lines leaves a line to dim. The change is older
  // than LATEST_FRESH_MS, so only the previous visit marks it.
  const round = (k) => k.split(':')[0];
  const changed = keys.find((k) => keys.some((o) => o !== k && round(o) === round(k)));
  ok('the demo has a round of two followed lines', !!changed);
  const snapshot = stored();
  snapshot[dayKey].lines[changed].fp = 'changed';
  snapshot[dayKey].seenAt = W.Date.now() - 30 * 60_000;
  W.localStorage.setItem('kisatLatest', JSON.stringify(snapshot));
  // A real change comes with a new Last-Modified.
  demoJs.DEMO_WRITES.set(round(changed), W.Date.now() - 20 * 60_000);
  await appJs.render(true);
  await settle();
  ok('lights the dot on Uusimmat', !!segBtn('Uusimmat')?.querySelector('.seg-dot'));

  // --- Uusimmat ---
  await press('Uusimmat');
  const rows = [...D.querySelectorAll('#app > .list > a.row')];
  ok('lists the changed start first', !!rows[0] && rows.length > 1);
  // (Break on purpose: leave `visit` out of latestFresh.)
  ok(
    'and tints that row alone',
    rows[0].classList.contains('watched') && rows.slice(1).every((r) => !r.classList.contains('watched')),
  );
  // The row's link key holds the start's time. (Break on purpose: pass
  // rowHeadParts the change's time.)
  const startTime = (r) => {
    const t = new W.Date(decodeURIComponent(r.getAttribute('href')).split('/g/')[1].split('|')[0]);
    return `${String(t.getHours()).padStart(2, '0')}.${String(t.getMinutes()).padStart(2, '0')}`;
  };
  const sub = (r) => r.querySelector('.row-sub')?.textContent || '';
  log(`rows: ${rows.map((r) => `${r.querySelector('.row-time')?.textContent} ${sub(r)}`).join(' | ')}`);
  ok(
    "every row shows its start's time",
    rows.every((r) => r.querySelector('.row-time')?.textContent === startTime(r)),
  );
  ok('and the age of the change', sub(rows[0]).endsWith(' · 20 min sitten'));
  // A change from before the first render has its document's Last-Modified.
  // (Break on purpose: stop setting lastModified for a demo document in
  // fetchJson.)
  ok(
    'and every other row the age of its last write',
    rows.slice(1).every((r) => / t sitten$/.test(sub(r))),
  );
  const lines = [...rows[0].querySelectorAll('.watch-row-athlete')];
  // (Break on purpose: dim no line in latestRows.)
  ok(
    'and dims every line of it but the changed one',
    lines.length > 1 && lines.filter((l) => !l.classList.contains('latest-old')).length === 1,
  );
  ok('no line of an untinted row is dimmed', !D.querySelector('a.row:not(.watched) .latest-old'));
  ok('has neither day tabs nor Ottelut', !D.querySelector('.days') && !D.querySelector('details.fold'));

  // --- Back in Seuratut ---
  await press('Seuratut');
  // (Break on purpose: drop the seenAt write from trackLatest.)
  ok('the dot is gone once Uusimmat was on screen', !D.querySelector('.seg-dot'));

  // --- A new field line's attempts ---
  // An attempt can leave a field line's best mark as it was, so a new field
  // line lists its attempts. The new track line lists none.
  const fieldRounds = new Set(
    Object.values(demoJs.DEMO_EVENTS)
      .filter((e) => e.EventCategory === 'Field')
      .flatMap((e) => (e.Rounds || []).map((r) => r.Id)),
  );
  const field = keys.find((k) => fieldRounds.has(round(k)) && round(k) !== round(changed));
  log(`the changed lines: ${changed} and ${field}`);
  ok('the demo has a followed field line', !!field && !fieldRounds.has(round(changed)));
  const again = stored();
  again[dayKey].lines[field].fp = 'changed';
  W.localStorage.setItem('kisatLatest', JSON.stringify(again));
  demoJs.DEMO_WRITES.set(round(field), W.Date.now());
  await press('Uusimmat');
  const series = [...D.querySelectorAll('.latest-attempts')];
  log(`series: ${series.map((s) => [...s.children].map((c) => c.textContent).join(' ')).join(' | ')}`);
  // (Break on purpose: draw no series in latestRows, or draw a track line's.)
  ok(
    'a new field line lists its attempts under it',
    series.length === 1 &&
      series[0].children.length > 0 &&
      series[0].previousElementSibling?.classList.contains('watch-row-athlete'),
  );
  ok(
    'and marks the newest',
    series[0]?.lastElementChild?.classList.contains('att-new') && series[0].querySelectorAll('.att-new').length === 1,
  );

  // --- The scroll position on a mode tab ---
  // The tabs are at the top of the page.
  const openFirstStart = async () => {
    appJs.navigate(D.querySelector('#app > .list > a.row').getAttribute('href'));
    await settle();
    await back();
  };
  await press('Koko päivä');
  W.scrollTo(0, 600);
  ok('Koko päivä scrolls to 600', W.scrollY === 600);
  await openFirstStart();
  ok('back from a start keeps the position', W.scrollY === 600);
  W.scrollTo(0, 0);
  await press('Seuratut');
  log(`Seuratut: y ${W.scrollY}`);
  // (Break on purpose: drop saveScroll from setMode in filterBar.)
  ok('a tab at the top opens the next mode at the top', W.scrollY === 0);
  await press('Uusimmat');
  W.scrollTo(0, 200);
  ok('Uusimmat scrolls to 200', W.scrollY === 200);
  await openFirstStart();
  log(`Uusimmat after a start: y ${W.scrollY}`);
  // (Break on purpose: give Uusimmat a scroll key in renderComp.)
  ok('Uusimmat opens at the top', W.scrollY === 0);

  demoJs.DEMO_WRITES.clear();
  W.Date.now = realNow;
  appJs.setFetchJson(realFetchJson);
  appJs.setActiveFollow(null);
}
