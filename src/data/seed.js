// Mock data for one fictional team. Times are minutes from midnight today,
// so yesterday is negative. The demo clock is fixed at 4:10 PM.
export const at = (day, h, m = 0) => day * 1440 + h * 60 + m;
export const NOW = at(0, 16, 10);

export const people = {
  ananya: { name: 'Ananya Rao', role: 'Engineering manager' },
  rohan: { name: 'Rohan Mehta', role: 'Backend' },
  priya: { name: 'Priya Nair', role: 'Backend' },
  meera: { name: 'Meera Iyer', role: 'Platform' },
  kabir: { name: 'Kabir Shah', role: 'Frontend' },
  dev: { name: 'Dev Patel', role: 'Mobile' },
  sana: { name: 'Sana Qureshi', role: 'QA' },
  arjun: { name: 'Arjun Das', role: 'Product design' },
};
export const ME = 'ananya';

// impact: 'outage' | 'some' | 'indirect' | 'none'
export const seedItems = [
  {
    id: 'WR-101', title: 'Payment webhooks are failing for Brightcart', owner: 'rohan', status: 'open',
    due: at(0, 17, 30), impact: 'outage', blocks: ['sana'], waitingOn: 'ananya', blockedSince: at(0, 14, 5),
    ask: 'Approve rolling back today’s release',
    summary: 'Brightcart has not received payment confirmations since the 1:20 PM release. Rohan has a rollback ready and needs your approval. Sana cannot finish release testing until it is out.',
    signals: [
      { source: 'Email', who: 'Brightcart support', time: at(0, 13, 42), text: 'We have not received a payment confirmation since 1:20 PM. Our orders are stuck. Please treat this as urgent.' },
      { source: 'Jira', who: 'Rohan Mehta', time: at(0, 14, 5), text: 'Root cause found: the signature check rejects the old key. Priority raised to Highest.' },
      { source: 'GitHub', who: 'Rohan Mehta', time: at(0, 15, 10), text: 'Opened pull request 842: roll back webhook signature change. Checks passed. Needs manager approval.' },
      { source: 'Slack', who: 'Sana Qureshi', time: at(0, 15, 34), text: 'I can’t sign off payments testing until the rollback is live.' },
    ],
  },
  {
    id: 'WR-102', title: 'Approve production database access for Rohan and Priya', owner: 'meera', status: 'open',
    due: at(0, 18, 0), impact: 'none', blocks: ['rohan', 'priya'], waitingOn: 'ananya', blockedSince: at(-1, 14, 0),
    ask: 'Approve read-only access for two engineers',
    summary: 'Meera has the access change ready. Company policy needs a manager’s approval. Rohan and Priya have been unable to check the ledger migration since yesterday afternoon.',
    signals: [
      { source: 'Jira', who: 'Priya Nair', time: at(-1, 14, 0), text: 'Blocked: need read-only access to verify the ledger migration.' },
      { source: 'Slack', who: 'Meera Iyer', time: at(-1, 16, 20), text: 'Ready to grant this as soon as Ananya approves.' },
      { source: 'Email', who: 'Access requests', time: at(0, 9, 0), text: 'Reminder: 1 request is waiting for your approval. It expires at 6:00 PM today.' },
    ],
  },
  {
    id: 'WR-103', title: 'Sign off mobile release 4.8', owner: 'dev', status: 'open',
    due: at(1, 11, 0), impact: 'indirect', blocks: ['dev', 'sana'], waitingOn: 'ananya', blockedSince: at(0, 11, 45),
    ask: 'Decide whether 4.8 ships with one known issue',
    summary: 'The build is ready apart from one low-severity layout issue on small phones. Dev and Sana need a go or no-go from you before tomorrow’s 11:00 AM store submission.',
    signals: [
      { source: 'Slack', who: 'Dev Patel', time: at(0, 11, 45), text: '4.8 is ready. One layout issue on small screens. OK to ship and fix in 4.8.1?' },
      { source: 'Jira', who: 'Sana Qureshi', time: at(0, 12, 30), text: '46 of 47 release checks passed. The one failure is low severity.' },
    ],
  },
  {
    id: 'WR-105', title: 'Update the sign-in library to close a security hole', owner: 'meera', status: 'open',
    due: at(-1, 17, 0), impact: 'some', blocks: [], waitingOn: null, blockedSince: null, ask: null,
    summary: 'The security update was due yesterday. Meera has a branch open, but two tests still fail.',
    signals: [
      { source: 'GitHub', who: 'Security alerts', time: at(-3, 10, 0), text: 'High severity: sign-in library needs an update.' },
      { source: 'GitHub', who: 'Meera Iyer', time: at(0, 10, 25), text: 'Pushed 2 commits to the update branch. 2 tests failing.' },
    ],
  },
  {
    id: 'WR-106', title: 'Invoice PDFs show the wrong tax for three accounts', owner: null, status: 'open',
    due: at(0, 18, 30), impact: 'some', blocks: [], waitingOn: null, blockedSince: null, ask: 'Choose an owner',
    summary: 'Finance needs corrected invoices for three accounts before they are sent tonight. Nobody owns this yet.',
    signals: [
      { source: 'Email', who: 'Finance team', time: at(0, 12, 10), text: 'Three invoices show 18% instead of 12%. We send them at 6:30 PM today.' },
      { source: 'Jira', who: 'Support', time: at(0, 12, 40), text: 'Ticket created. No assignee.' },
    ],
  },
  {
    id: 'WR-104', title: 'Final design for the refund flow', owner: 'arjun', status: 'open',
    due: at(1, 17, 0), impact: 'indirect', blocks: ['kabir'], waitingOn: 'arjun', blockedSince: at(-1, 10, 30), ask: null,
    summary: 'Kabir has finished everything he can on refunds and needs the final screens from Arjun. Arjun has been on the pricing page since yesterday.',
    signals: [
      { source: 'Slack', who: 'Kabir Shah', time: at(-1, 10, 30), text: 'I’m stuck on refunds until I get the final screens.' },
      { source: 'Slack', who: 'Arjun Das', time: at(-1, 15, 0), text: 'Pricing page is taking all my time. Will try tomorrow.' },
      { source: 'Jira', who: 'Kabir Shah', time: at(0, 9, 40), text: 'Status changed to Blocked.' },
    ],
  },
  {
    id: 'WR-107', title: 'Review the payment retry change', owner: 'rohan', status: 'open',
    due: at(1, 15, 0), impact: 'none', blocks: ['priya'], waitingOn: 'rohan', blockedSince: at(-1, 12, 15), ask: null,
    summary: 'Priya’s pull request has waited over a day for Rohan’s review. Rohan has been on the Brightcart problem since this afternoon.',
    signals: [
      { source: 'GitHub', who: 'Priya Nair', time: at(-1, 12, 15), text: 'Requested a review from Rohan on pull request 836: retry failed payments.' },
      { source: 'Slack', who: 'Priya Nair', time: at(0, 11, 5), text: 'Gentle nudge on 836 when you have a minute.' },
    ],
  },
  {
    id: 'WR-108', title: 'Reply to finance about next quarter’s hiring', owner: 'ananya', status: 'open',
    due: at(3, 12, 0), impact: 'none', blocks: [], waitingOn: 'ananya', blockedSince: null, ask: 'Confirm the number of open roles',
    summary: 'Finance wants to know how many roles to budget for next quarter.',
    signals: [{ source: 'Email', who: 'Finance team', time: at(0, 10, 50), text: 'Can you confirm two backend roles and one QA role by the end of the week?' }],
  },
  {
    id: 'WR-111', title: 'Brightcart asks for a way to export transactions', owner: 'priya', status: 'open',
    due: at(4, 17, 0), impact: 'indirect', blocks: [], waitingOn: null, blockedSince: null, ask: null,
    summary: 'A feature request from a current customer. Priya is estimating the work.',
    signals: [{ source: 'Email', who: 'Brightcart support', time: at(-2, 15, 30), text: 'Is there a way to export our transactions every night?' }],
  },
  {
    id: 'WR-109', title: 'Checkout test fails about one run in ten', owner: 'sana', status: 'open',
    due: at(4, 17, 0), impact: 'none', blocks: [], waitingOn: null, blockedSince: null, ask: null,
    summary: 'The test passes on a second run. Sana is collecting examples.',
    signals: [{ source: 'GitHub', who: 'Test run', time: at(0, 8, 50), text: 'Checkout test failed, then passed on retry.' }],
  },
  {
    id: 'WR-110', title: 'Reports page takes eight seconds to load', owner: 'kabir', status: 'open',
    due: at(4, 17, 0), impact: 'none', blocks: [], waitingOn: null, blockedSince: null, ask: null,
    summary: 'Kabir picked this up while waiting for the refund designs.',
    signals: [{ source: 'Jira', who: 'Kabir Shah', time: at(0, 9, 55), text: 'Started. First finding: we load every report at once.' }],
  },
  {
    id: 'WR-112', title: 'Android sign-in loop', owner: 'dev', status: 'done', doneAt: at(0, 11, 20),
    due: at(0, 12, 0), impact: 'some', blocks: [], waitingOn: null, blockedSince: null, ask: null,
    summary: 'Fixed and released. Support confirmed with two customers.',
    signals: [{ source: 'Jira', who: 'Dev Patel', time: at(0, 11, 20), text: 'Fix released. Closing.' }],
  },
];

export const seedEvents = [
  { time: at(0, 9, 40), text: 'Kabir marked the refund flow as blocked', item: 'WR-104', kind: 'blocked' },
  { time: at(0, 11, 20), text: 'Dev fixed the Android sign-in loop', item: 'WR-112', kind: 'done' },
  { time: at(0, 11, 45), text: 'Release 4.8 is ready for sign-off', item: 'WR-103', kind: 'info' },
  { time: at(0, 12, 10), text: 'Finance reported wrong tax on three invoices', item: 'WR-106', kind: 'urgent' },
  { time: at(0, 13, 42), text: 'Brightcart reported missing payment confirmations', item: 'WR-101', kind: 'urgent' },
  { time: at(0, 15, 10), text: 'Rohan opened the rollback for approval', item: 'WR-101', kind: 'info' },
];
