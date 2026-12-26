import { fileURLToPath } from 'node:url';
// Builds the high-fidelity screens for the design canvas from the mock data and shared style rules.
// Classes become inline styles so every element can be edited on the canvas.
import { readWorkbook } from '../scripts/workbook.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { seedItems, seedEvents, people, ME, NOW } from '../src/data/seed.js';
import { reasons, BANDS } from '../src/lib/priority.js';
import { rank } from '../supabase/functions/_shared/priority.js';
import { clock, when, dueText, waited, initials, first } from '../src/lib/format.js';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const vars = Object.fromEntries([...css.match(/:root\{([^}]*)\}/)[1].matchAll(/(--\w+):([^;]+)/g)].map((m) => [m[1], m[2]]));
const shared = css.split('/* End of shared rules')[0];
const rules = Object.fromEntries([...shared.matchAll(/^\.([\w-]+)\{([^}]*)\}/gm)].map((m) => [m[1], m[2].replace(/var\((--\w+)\)/g, (_, v) => vars[v])]));
const inline = (html) => html.replace(/ class="([^"]+)"/g, (_, names) => {
  const s = names.split(' ').map((n) => { if (!rules[n]) throw new Error('No rule: ' + n); return rules[n]; }).join(';').replace(/"/g, "'");
  return ` style="box-sizing:border-box;min-width:0;${s}"`;
});

const wb = await readWorkbook(fileURLToPath(new URL('../data/WorkRadar demo data.xlsx', import.meta.url)), '2026-12-28');
const mins = (t) => (t ? Math.round((new Date(t) - new Date('2026-12-28T00:00:00+05:30')) / 60000) : null);
const items = rank(wb.tasks.filter((t) => t.status !== 'done').map((t) => ({ ...t, waiting: wb.task_waiting.filter((w) => w.task_id === t.id).map((w) => w.person_id) })), { now: wb.settings.demo_now, viewer: ME })
  .map((t) => ({ ...t, due: mins(t.due_at), owner: t.owner_id, blocks: t.waiting, waitingOn: t.waiting_on, blockedSince: mins(t.blocked_since), ask: t.decision_needed, signals: wb.messages.filter((m) => m.task_id === t.id).map((m) => ({ source: m.source, who: m.sender, time: mins(m.sent_at), text: m.body })) }));
const get = (id) => items.find((i) => i.id === id);
const mark = '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M3 19h7l6-12h7" fill="none" stroke="#14171c" stroke-width="4"></path><circle cx="16" cy="7" r="4.5" fill="#cf1f14"></circle></svg>';
const lens = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="#565d68" stroke-width="2"></circle><path d="M13 13l5 5" stroke="#565d68" stroke-width="2"></path></svg>';
const who = (id, label) => id
  ? `<span class="who"><span class="av">${initials(people[id].name)}</span>${label ?? first(people[id].name)}</span>`
  : '<span class="who"><span class="av av-none">?</span>No owner</span>';
const top = (on, me = 'ananya') => { const html = `<header class="top"><a class="brand" href="Main.dc.html">${mark}WorkRadar</a>
<nav class="nav" aria-label="Main">${(me === 'ananya' ? [['today', 'Today', 'Main'], ['feed', 'Priority feed', 'PriorityFeed'], ['team', 'Team', 'Team']] : [['work', 'My work', 'MyWork'], ['plan', 'Planner', 'Planner']]).map(([k, l, f]) => `<a class="tab${on === k ? ' tab-on' : ''}" href="${f}.dc.html">${l}</a>`).join('')}</nav>
<label class="find">${lens}<input class="find-in" aria-label="Search work, people and messages" placeholder="Search work, people and messages"></label>
<div class="me"><span class="av">${initials(people[me].name)}</span><span>${people[me].name}</span></div></header>`; return on === 'search' ? html.replace(/<label class="find">[\s\S]*?<\/label>/, '<span style="flex:1"></span>') : html; };
const chain = (i) => `<a class="chain" href="ItemDetails.dc.html"><span class="rail"><span>${i.blocks.map((b) => first(people[b].name)).join(', ')}</span><span class="track"></span><span class="wait">waiting ${waited(i.blockedSince)} for</span><span class="track"></span><span>${i.waitingOn === ME ? 'You' : first(people[i.waitingOn].name)}</span></span><span class="s">${i.title}</span></a>`;

const attention = items.filter((i) => i.band === 'now');
const blocked = items.filter((i) => i.blocks.length).sort((a, b) => a.blockedSince - b.blockedSince);

const dashboard = `<div class="page">${top('today')}
<section class="hero"><div class="brief"><p class="meta">Briefing at ${clock(NOW)}</p>
<h1 class="h1">Three decisions from you would unblock four people</h1>
<p class="para">Start with <a class="ref" href="ItemDetails.dc.html">the Brightcart rollback</a>: payment confirmations have been failing since 1:20 PM and the fix only needs your approval. Then approve <a class="ref" href="ItemDetails.dc.html">database access</a> before 6:00 PM, because Rohan and Priya have been stuck since yesterday. <a class="ref" href="ItemDetails.dc.html">Release 4.8</a> needs a go or no-go before tomorrow at 11:00 AM. Nobody owns <a class="ref" href="ItemDetails.dc.html">the invoice tax error</a> yet, and those invoices go out tonight.</p>
<div class="byline"><span>Written by Claude from ${items.length} open items</span><button type="button" class="btn">Refresh briefing</button></div></div>
<div class="alarm"><h2 class="h2">Needs attention now</h2>${attention.map((i) => `<a class="alarm-row" href="ItemDetails.dc.html"><span class="alarm-t">${i.title}</span><span class="alarm-s">${i.ask}. ${dueText(i.due)}.</span></a>`).join('')}</div></section>
<section class="mid"><div class="col"><div class="head"><h2 class="h2">Top work today</h2><a class="link" href="PriorityFeed.dc.html">See all ${items.length}</a></div>
${items.slice(0, 5).map((i, n) => `<a class="trow" href="ItemDetails.dc.html"><span class="num">${n + 1}</span><span><span class="t">${i.title}</span><span class="s">${reasons(i).slice(0, 2).join(' · ')}</span></span>${who(i.owner)}</a>`).join('')}</div>
<div class="col-b"><h2 class="h2">Who is blocked</h2>${blocked.map(chain).join('')}</div></section>
<section class="day"><h2 class="h2">What happened today</h2><div class="stops">${seedEvents.map((e) => `<a class="stop" href="ItemDetails.dc.html"><span class="bar"><span class="dot${e.kind === 'info' ? '' : ' dot-' + e.kind}"></span></span><span class="time">${clock(e.time)}</span><span class="stop-t">${e.text}</span></a>`).join('')}</div></section></div>`;

const bandNote = { now: '60 points and above', today: '35 to 59 points', later: 'Below 35 points' };
const row = (i) => `<article class="frow"><span class="num">${i.score}</span><div><a class="ft" href="ItemDetails.dc.html">${i.title}</a><span class="s">${reasons(i).join(' · ')}</span></div>${who(i.owner)}<div class="acts"><button type="button" class="btn">Assign</button><button type="button" class="btn">Snooze</button><button type="button" class="btn">Mark done</button></div></article>`;
const feed = `<div class="page">${top('feed')}<main class="main"><h1 class="title">Priority feed</h1><p class="meta">Ranked by what it costs if you wait. Every score can be opened and checked.</p>
<div class="chips">${[['All', items.length], ['Waiting on you', items.filter((i) => i.waitingOn === ME).length], ['Blocking someone', blocked.length], ['No owner', items.filter((i) => !i.owner).length], ['Snoozed', 0], ['Done', 3]].map(([l, n], k) => `<button type="button" class="chip${k ? '' : ' chip-on'}">${l} <span>${n}</span></button>`).join('')}</div>
${['now', 'today', 'later'].map((b) => `<h2 class="band band-${b}">${BANDS[b]}<span class="band-s">${bandNote[b]}</span></h2>${items.filter((i) => i.band === b).slice(0, 3).map(row).join('')}`).join('')}<div style="padding:16px"><button type="button" class="btn">Show ${items.length - 9} more</button></div></main></div>`;

const d = get('WR-101');
const detail = `<div class="page">${top('feed')}<main class="main"><a class="link" href="PriorityFeed.dc.html">Back to priority feed</a>
<div class="detail"><div><h1 class="title">${d.title}</h1><p class="meta">${d.id} · Owned by ${people[d.owner].name} · ${dueText(d.due)}</p><p class="lead">${d.summary}</p>
<div class="ask"><span>Waiting on you: ${d.ask.toLowerCase()}</span><button type="button" class="btn btn-main">Mark done</button></div>
<div class="acts" style="margin-top:14px"><button type="button" class="btn">Assign to someone else</button><button type="button" class="btn">Snooze</button><button type="button" class="btn">Draft a message with AI</button></div>
<h2 class="h3">What each tool says</h2>${d.signals.map((s) => `<div class="sig"><span class="src">${s.source}</span><div><span class="s">${s.who}, ${when(s.time)}</span><p class="quote">${s.text}</p></div></div>`).join('')}</div>
<aside class="side"><h2 class="h2">Why it is first</h2><div class="big">${d.score}</div><p class="meta">out of 100 points</p>${d.factors.map((f) => `<div class="fac"><div class="fac-h"><span>${f.label}</span><span>${f.points} of ${f.max}</span></div><div class="meter"><div class="fill" style="width:${(f.points / f.max) * 100}%"></div></div><span class="s">${f.text}</span></div>`).join('')}</aside></div></main></div>`.replace(/(class="[^"]+") style="([^"]+)"/g, 'data-x="$2" $1');

const hit = (t) => t.replace(/(brightcart)/gi, '<span class="mark">$1</span>');
const found = items.filter((i) => JSON.stringify(i).toLowerCase().includes('brightcart'));
const search = `<div class="page">${top('search')}<main class="main"><h1 class="title">Search</h1><label class="box" style="margin-top:18px">${lens}<input class="find-in" aria-label="Search" value="brightcart"></label>
<div class="chips">${['Everything', 'Slack', 'Jira', 'GitHub', 'Email'].map((l, k) => `<button type="button" class="chip${k ? '' : ' chip-on'}">${l}</button>`).join('')}</div>
<p class="meta">${found.length} items mention “brightcart”</p>
${found.map((i) => { const s = i.signals.find((x) => /brightcart/i.test(x.text + x.who)); return `<a class="res" href="ItemDetails.dc.html"><span class="t">${hit(i.title)}</span><span class="s">Score ${i.score} · ${people[i.owner].name} · ${dueText(i.due)}</span><p class="quote" style="margin-top:8px">${s ? `<b>${s.source}:</b> ${hit(s.who)}, “${s.text}”` : hit(i.summary)}</p></a>`; }).join('')}</main></div>`.replace(/(class="[^"]+") style="([^"]+)"/g, 'data-x="$2" $1');

const empty = `<div class="page">${top('feed')}<main class="main"><h1 class="title">Priority feed</h1><p class="meta">Checked at ${clock(NOW)}</p><section class="empty" style="margin-top:24px"><h2 class="h1" style="margin:0">You are clear for today</h2><p class="para">Nobody is blocked and nothing is waiting on you. Snoozed work comes back when you asked for it.</p><div class="acts"><button type="button" class="btn btn-main">See what got done</button><button type="button" class="btn">View snoozed work</button></div></section></main></div>`.replace(/(class="[^"]+") style="([^"]+)"/g, 'data-x="$2" $1');
const error = `<div class="page">${top('feed')}<main class="main"><h1 class="title">Priority feed</h1><section class="fail" style="margin-top:24px"><h2 class="h1" style="margin:0">We could not load your work</h2><p class="para">WorkRadar cannot reach your tools right now. Nothing has been lost, and actions you already took are saved.</p><div class="acts"><button type="button" class="btn btn-main">Try again</button><button type="button" class="btn">Show the last saved view</button></div></section></main></div>`.replace(/(class="[^"]+") style="([^"]+)"/g, 'data-x="$2" $1');

const partial = feed.replace('<main', `<div class="warn"><span>Slack is not responding. Everything else is up to date.</span><button type="button" class="btn">Try again</button></div><main`).replace(/<h2 class="band band-today">[\s\S]*(?=<\/main>)/, '');

// ---- Screens for version 2. Everything below comes from the demo workbook.
const T = Object.fromEntries(wb.tasks.map((t) => [t.id, t]));
const NOWMS = new Date(wb.settings.demo_now).getTime();
const day = (t) => new Date(new Date(t).getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
const hm = (t) => new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).format(new Date(t));
const DAYS = [0, 1, 2, 3, 4].map((n) => { const d = new Date(Date.UTC(2026, 11, 28 + n)); return { key: d.toISOString().slice(0, 10), name: n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(d), date: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d) }; });
const due2 = (t) => (new Date(t.due_at).getTime() < NOWMS ? 'Overdue' : day(t.due_at) === DAYS[0].key ? `Due ${hm(t.due_at)}` : day(t.due_at) === DAYS[1].key ? `Tomorrow, ${hm(t.due_at)}` : `Due ${DAYS.find((d) => d.key === day(t.due_at))?.name ?? '2 Jan'}`);
const hrs = (n) => `${+n} h`;
const ago = (t) => `${Math.floor((NOWMS - new Date(t).getTime()) / 3600e3)} h`;
const own = (p) => wb.tasks.filter((t) => t.owner_id === p);
const stuckOn = (p) => wb.task_waiting.filter((w) => w.person_id === p).map((w) => T[w.task_id]).filter((t) => t.status !== 'done');
const heldBy = (p) => wb.tasks.filter((t) => t.waiting_on === p && t.status !== 'done' && wb.task_waiting.some((w) => w.task_id === t.id));
const line = (left, since, right, title) => `<a class="chain" href="ItemDetails.dc.html"><span class="rail"><span>${left}</span><span class="track"></span><span class="wait">waiting ${since} for</span><span class="track"></span><span>${right}</span></span><span class="s">${title}</span></a>`;
const todo = (t, mine) => `<div class="todo">${mine ? `<button type="button" class="tick${t.status === 'done' ? ' tick-on' : ''}" aria-label="Mark done: ${t.title}"></button>` : `<span class="dot${t.status === 'done' ? ' dot-done' : ''}"></span>`}<div><a class="ft" href="ItemDetails.dc.html">${t.title}</a>${t.status === 'in_progress' ? '<span class="s">In progress</span>' : ''}</div><span><span class="from">${t.source}</span></span><span>${t.status === 'done' ? 'Done' : due2(t)}</span><span>${hrs(t.hours)}</span></div>`;
const rohanSum = (you) => ({ h: 'The Brightcart rollback needs one approval', p: `Rohan’s fix for <a class="ref" href="ItemDetails.dc.html">the Brightcart failure</a> is ready and waiting for Ananya’s approval. He cannot check <a class="ref" href="ItemDetails.dc.html">the ledger migration</a> until his <a class="ref" href="ItemDetails.dc.html">database access</a> is approved. Priya is waiting for his review of <a class="ref" href="ItemDetails.dc.html">the payment retry change</a>, due tomorrow.`, by: you ? 'Written by Claude. Ananya sees this same summary.' : 'Written by Claude. Rohan sees this same summary.' });
const summary = (you) => { const x = rohanSum(you); return `<section class="sum"><p class="meta">Summary at 4:10 PM</p><h2 class="sum-h">${x.h}</h2><p class="para">${x.p}</p><div class="byline"><span>${x.by}</span><button type="button" class="btn">Refresh</button></div></section>`; };
const personBody = (p, mine) => {
  const xs = own(p), open = xs.filter((t) => t.status !== 'done'), now = open.filter((t) => t.planned_for === DAYS[0].key), later = open.filter((t) => t.planned_for > DAYS[0].key), n = first(people[p].name);
  const held = heldBy(p), stuck = stuckOn(p);
  return `${summary(mine)}<div class="duo"><section><h2 class="h3">${mine ? 'Waiting on you' : `Waiting on ${n}`}</h2>${held.map((t) => line(wb.task_waiting.filter((w) => w.task_id === t.id).map((w) => first(people[w.person_id].name)).join(', '), ago(t.blocked_since), mine ? 'You' : n, t.title)).join('')}</section><section><h2 class="h3">${mine ? 'You are' : `${n} is`} waiting for</h2>${stuck.map((t) => line(mine ? 'You' : n, ago(t.blocked_since), first(people[t.waiting_on].name), t.title)).join('')}</section></div>
<div class="head"><h2 class="h3">Today</h2>${mine ? '<button type="button" class="btn btn-main" style="margin-bottom:12px">Add a task</button>' : ''}</div>${now.map((t) => todo(t, mine)).join('')}<h2 class="h3">Later</h2>${later.sort((a, b) => a.planned_for.localeCompare(b.planned_for)).map((t) => todo(t, mine)).join('')}`;
};
const myWork = `<div class="page">${top('work', 'rohan')}<main class="main"><h1 class="title">My work</h1><p class="meta">${own('rohan').filter((t) => t.status !== 'done').length} open tasks from Slack, Jira, GitHub, email and your own list</p><div style="margin-top:22px">${personBody('rohan', true)}</div></main></div>`;
const personPage = `<div class="page">${top('team')}<main class="main"><a class="link" href="Team.dc.html">Back to team</a><div class="head" style="margin-top:16px"><div><h1 class="title">Rohan Mehta</h1><p class="meta">Backend · ${own('rohan').filter((t) => t.status !== 'done').reduce((s, t) => s + t.hours, 0)} open hours</p></div><button type="button" class="btn">Give Rohan a task</button></div><div style="margin-top:22px">${personBody('rohan', false)}</div></main></div>`;
const planner = `<div class="page">${top('plan', 'rohan')}<main class="main"><div class="head"><div><h1 class="title">Planner</h1><p class="meta">Choose the day you will work on each task</p></div><button type="button" class="btn btn-main">Add a task</button></div><div class="week">${DAYS.map((d, n) => { const xs = own('rohan').filter((t) => t.status !== 'done' && t.planned_for === d.key), h = xs.reduce((s, t) => s + t.hours, 0); return `<section class="dayc${n ? '' : ' dayc-now'}"><h2 class="t" style="margin:0">${d.name}</h2><span class="s">${d.date} · ${h ? hrs(h) + ' planned' : 'nothing planned'}</span>${xs.map((t) => `<article class="card"><a class="t" style="color:#14171c;text-decoration:none" href="ItemDetails.dc.html">${t.title}</a><span class="s">${hrs(t.hours)} · ${t.source}</span><span class="s">${due2(t)}</span><button type="button" class="btn" style="margin-top:10px">Plan for</button></article>`).join('')}</section>`; }).join('')}</div></main></div>`;
const crew = Object.keys(people).filter((p) => p !== ME).map((p) => { const open = own(p).filter((t) => t.status !== 'done').sort((a, b) => new Date(a.due_at) - new Date(b.due_at)); const doing = open.find((t) => t.status === 'in_progress' && t.planned_for === DAYS[0].key) ?? open.find((t) => t.status === 'in_progress') ?? open[0]; return { p, open, doing, stuck: stuckOn(p)[0], h: open.reduce((s, t) => s + t.hours, 0) }; }).sort((a, b) => !!b.stuck - !!a.stuck || people[a.p].name.localeCompare(people[b.p].name));
const team = `<div class="page">${top('team')}<main class="main"><h1 class="title">Team</h1><p class="meta">Blocked people first, then by name. Nobody is ranked by output.</p><div style="margin-top:22px"><div class="team thead" style="border-top:0"><span>Person</span><span>Working on</span><span>Waiting for</span><span>Open</span><span>Next due</span></div>${crew.map((c) => `<div class="team"><a class="who" style="color:#14171c;text-decoration:none" href="Person.dc.html"><span class="av">${initials(people[c.p].name)}</span><span><span class="t">${people[c.p].name}</span><span class="s">${people[c.p].role}</span></span></a><span>${c.doing.title}</span><span>${c.stuck ? `<span class="badge">${c.stuck.waiting_on === ME ? 'You' : first(people[c.stuck.waiting_on].name)}, ${ago(c.stuck.blocked_since)}</span><span class="s">${c.stuck.title}</span>` : '<span class="s">Nobody</span>'}</span><span>${hrs(c.h)}</span><span>${due2(c.open[0])}</span></div>`).join('')}</div></main></div>`;
const about = { Slack: 'Requests and questions from team channels', Jira: 'Tickets, status changes and release checks', GitHub: 'Pull requests, reviews and alerts', Email: 'Customers, finance and other teams', 'Added by hand': 'Tasks people typed into WorkRadar' };
const connections = `<div class="page">${top('')}<main class="main"><h1 class="title">Connections</h1><p class="meta">Where the work in WorkRadar comes from</p><div class="ask" style="background:#ffe3a3;font-weight:600">This demo reads made-up messages from a workbook. It is not linked to real accounts.</div><div style="margin-top:20px">${Object.keys(about).map((k) => `<div class="conn"><span class="h2" style="margin:0">${k}</span><span>${about[k]}</span><span style="text-align:right"><b>${wb.messages.filter((m) => m.source === k).length} ${k === 'Added by hand' ? 'tasks' : 'messages'}</b><span class="s">${k === 'Added by hand' ? 'From the team' : 'Sample data'}</span></span></div>`).join('')}</div></main></div>`;
const signIn = `<div class="split"><div class="half"><div class="brand">${mark}WorkRadar</div><h1 class="title" style="margin-top:36px">Sign in</h1><label class="field">Email<input class="input" type="email" value="rohan@workradar.test"></label><label class="field">Password<input class="input" type="password" value="demodemo"></label><button type="button" class="btn btn-main wide">Sign in</button><h2 class="h3">Or open the demo</h2><div class="stack"><a class="btn" href="Main.dc.html">As Ananya, manager</a><a class="btn" href="MyWork.dc.html">As Rohan, team member</a></div><p class="s" style="margin-top:16px">The team, customers and messages are made up.</p></div><div class="half half-red"><p class="h1" style="font-size:52px">Know what needs you, and who is stuck</p><p class="para">One list for each person, built from Slack, Jira, GitHub and email. One clear view for their manager.</p></div></div>`;
const fix = (h) => h.replace(/(class="[^"]+") style="([^"]+)"/g, 'data-x="$2" $1');

const W = 1360;
const screens = [
  ['Main', 'Dashboard', dashboard, 1180], ['PriorityFeed', 'Priority feed', feed, 1340], ['ItemDetails', 'Item details', detail, 1030],
  ['Search', 'Search', search, 840], ['Empty', 'Empty state', empty, 520], ['Error', 'Error: nothing loads', error, 500], ['SourceDown', 'Error: one tool is down', partial, 690],
  ['SignIn', 'Sign in', fix(signIn), 760], ['MyWork', 'My work, team member', fix(myWork), 1152], ['Planner', 'Planner, team member', fix(planner), 955], ['Team', 'Team, manager', fix(team), 975],
  ['Person', 'Person page, manager', fix(personPage), 1175], ['Connections', 'Connections', fix(connections), 770],
];
const out = process.argv[2] ?? new URL('./canvas', import.meta.url).pathname;
mkdirSync(`${out}/project`, { recursive: true });
const boards = {};
screens.forEach(([file, title, html, h], n) => {
  const body = inline(html).replace(/ data-x="([^"]+)" style="/g, ' style="$1;').replace(/style="([^";]+(?:;[^";]+)?);(box-sizing[^"]*)"/g, 'style="$2;$1"');
  writeFileSync(`${out}/project/${file}.dc.html`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400..900&amp;display=swap">
<style>
body{margin:0}
a{color:#0a4dff}a:hover{color:#0036c2}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${W},"height":${h}}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
`);
  boards[`${file}.dc.html`] = { x: (n < 3 ? n : n < 7 ? n - 3 : n < 10 ? n - 7 : n - 10) * (W + 80), y: n < 3 ? 0 : n < 7 ? 1565 : n < 10 ? 2500 : 3960, w: W, h, title, expand: 'fill', is_interactive: true };
});
writeFileSync(`${out}/project/canvas.json`, JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: 'WorkRadar screens', launch: { view: 'canvas' }, pages: [], boards, order: Object.keys(boards), notes: {}, designSystems: [] }, null, 2));

// One self-contained page for the Figma import: every screen, in order.
writeFileSync(`${out}/figma.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>WorkRadar screens</title><style>@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${readFileSync(new URL('../src/fonts/figtree.woff2', import.meta.url)).toString('base64')}) format('woff2');font-weight:300 900}body{margin:0;width:${W}px}.screen{width:${W}px;background:#fff}</style></head><body>${screens.map(([file, title, html]) => `<div class="screen" id="${file}" data-name="${title}" aria-label="${title}">${inline(html).replace(/ data-x="([^"]+)" style="([^"]*)"/g, ' style="$2;$1"')}</div>`).join('')}</body></html>`);
