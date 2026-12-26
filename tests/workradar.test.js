import { describe, expect, it } from 'vitest';
import { seedItems, at, NOW } from '../src/data/seed.js';
import { rank, score, deadline } from '../src/lib/priority.js';
import { empty, reducer, search, view } from '../src/lib/store.js';
import { parseLinks, readBriefing, rulesBriefing, rulesDraft } from '../src/lib/briefing.js';

const get = (id) => seedItems.find((i) => i.id === id);
const run = (...actions) => actions.reduce(reducer, empty);

describe('ranking', () => {
  it('scores the Brightcart outage 77 and puts it first', () => {
    expect(score(get('WR-101')).total).toBe(77);
    expect(view(empty).open[0].id).toBe('WR-101');
  });
  it('never goes above 100', () => {
    const worst = { ...get('WR-101'), due: at(-2, 9), blocks: ['a', 'b', 'c'], blockedSince: at(-3, 9) };
    expect(score(worst).total).toBe(100);
  });
  it('treats a deadline that has passed as overdue', () => expect(deadline({ due: NOW - 1 })[0]).toBe(30));
  it('breaks ties by the earlier deadline', () => {
    const ids = rank(seedItems).map((i) => i.id);
    expect(ids.indexOf('WR-106')).toBeLessThan(ids.indexOf('WR-104'));
  });
});

describe('actions', () => {
  it('done removes the item and unblocks people', () => {
    const v = view(run({ type: 'done', id: 'WR-101' }));
    expect(v.open.some((i) => i.id === 'WR-101')).toBe(false);
    expect(v.blocked.some((i) => i.id === 'WR-101')).toBe(false);
  });
  it('snooze hides the item but its people stay blocked', () => {
    const v = view(run({ type: 'snooze', id: 'WR-101', until: '6:00 PM today' }));
    expect(v.open.some((i) => i.id === 'WR-101')).toBe(false);
    expect(v.blocked.some((i) => i.id === 'WR-101')).toBe(true);
  });
  it('assigning moves the wait to the new owner', () => {
    const v = view(run({ type: 'assign', id: 'WR-107', to: 'meera' }));
    expect(v.all.find((i) => i.id === 'WR-107')).toMatchObject({ owner: 'meera', waitingOn: 'meera' });
  });
  it('every action is logged and can be undone in order', () => {
    const two = run({ type: 'done', id: 'WR-101' }, { type: 'assign', id: 'WR-106', to: 'priya' });
    expect(two.log).toHaveLength(2);
    const back = reducer(reducer(two, { type: 'undo' }), { type: 'undo' });
    expect(back.changes).toEqual({});
    expect(back.log).toEqual([]);
  });
});

describe('search', () => {
  const { all } = view(empty);
  it('finds text inside messages', () => expect(search(all, 'orders are stuck').map((r) => r.item.id)).toEqual(['WR-101']));
  it('can be limited to one tool', () => expect(search(all, 'brightcart', 'Slack')).toEqual([]));
  it('returns nothing for an empty search', () => expect(search(all, '   ')).toEqual([]));
});

describe('AI answer check', () => {
  const { open } = view(empty);
  it('keeps sentences that link to real items and drops the rest', () => {
    const raw = 'Sure! {"headline":"Act","sentences":["Do [[WR-101|the rollback]].","Do [[WR-999|a made-up item]].","No link here."]}';
    expect(readBriefing(raw, open).sentences).toEqual(['Do [[WR-101|the rollback]].']);
  });
  it('rejects an answer with nothing usable', () => {
    expect(() => readBriefing('{"headline":"Hi","sentences":["All good."]}', open)).toThrow();
    expect(() => readBriefing('I cannot help', open)).toThrow();
  });
  it('shows an unknown link as plain text', () => expect(parseLinks('[[WR-999|x]]', new Set(['WR-101']))).toEqual([{ text: 'x' }]));
  it('the fallback briefing passes the same check', () => {
    const b = rulesBriefing(open);
    expect(b.headline).toBe('Three decisions from you would unblock four people');
    expect(readBriefing(JSON.stringify(b), open).sentences).toHaveLength(b.sentences.length);
  });
  it('the fallback draft never claims an approval', () => expect(rulesDraft(open[0])).not.toMatch(/approved/i));
});
