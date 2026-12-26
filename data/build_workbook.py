# Builds "WorkRadar demo data.xlsx": the twelve items the design was made with, plus everyday work for each person.
import json, pathlib
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.utils import get_column_letter as L
here = pathlib.Path(__file__).parent
story = json.loads((here / 'story.json').read_text())
P = story['people']
hhmm = lambda t: f'{(t % 1440) // 60:02d}:{t % 60:02d}'
at = lambda t: (None, None) if t is None else (t // 1440, hhmm(t))
HAND = 'Added by hand'
order = ['Email', 'Slack', 'Jira', 'GitHub', HAND]
# The day each story item is planned for, its hours, and whether work has started
plan = {'WR-101': (0, 1, 'In progress'), 'WR-102': (0, .5, 'To do'), 'WR-103': (0, 1, 'In progress'), 'WR-105': (0, 3, 'In progress'), 'WR-106': (0, 2, 'To do'),
        'WR-104': (1, 4, 'In progress'), 'WR-107': (1, 1, 'To do'), 'WR-108': (2, .5, 'To do'), 'WR-111': (3, 3, 'In progress'), 'WR-109': (2, 2, 'In progress'),
        'WR-110': (0, 4, 'In progress'), 'WR-112': (0, 2, 'Done')}
tasks, msgs, waits = [], [], []
for i in story['items']:
    d, h, st = plan[i['id']]
    first = min(i['signals'], key=lambda s: s['time'])
    bd, bt = at(i['blockedSince']); dd, dt = at(i['due']); fd, ft = at(i.get('doneAt'))
    tasks.append([i['id'], i['title'], i['summary'], i['owner'], first['source'], st, dd, dt, d, h, i['impact'], i['waitingOn'], bd, bt, i['ask'], fd, ft])
    waits += [[i['id'], b] for b in i['blocks']]
    msgs += [[s['source'], s['who'], *at(s['time']), s['text'], i['id']] for s in i['signals']]
# id, title, summary, owner, source, status, due day, due time, planned day, hours, impact, done time, [(who, day, time, text)]
more = [
 ('WR-113', 'Write up what caused the Brightcart failure', 'A one-page note on what broke, who was affected and how to prevent it.', 'rohan', HAND, 'To do', 1, '17:00', 1, 2, 'none', None, [('Rohan Mehta', 0, '15:40', 'Write up the Brightcart failure once the rollback is live.')]),
 ('WR-114', 'Check the ledger migration', 'Compare old and new totals. Cannot start until database access is approved.', 'rohan', 'Jira', 'To do', 2, '12:00', 1, 3, 'none', None, [('Rohan Mehta', -1, '14:10', 'Ready to verify totals as soon as I have read-only access.')]),
 ('WR-115', 'Add logging to payment confirmations', 'So the next failure shows up in our logs before a customer reports it.', 'rohan', 'GitHub', 'To do', 3, '17:00', 2, 2, 'none', None, [('Rohan Mehta', 0, '15:20', 'Opened issue 845: log every failed payment confirmation.')]),
 ('WR-116', 'Retry failed payments automatically', 'Code is finished. Waiting for Rohan’s review before it can merge.', 'priya', 'GitHub', 'In progress', 2, '17:00', 1, 2, 'indirect', None, [('Priya Nair', -1, '12:15', 'Pull request 836 is ready. Tests pass.')]),
 ('WR-117', 'Remove payment records older than seven years', 'A yearly clean-up that legal asked for.', 'priya', 'Email', 'To do', 4, '17:00', 3, 3, 'none', None, [('Legal team', -2, '11:00', 'Please confirm the yearly record clean-up will be done by the end of the week.')]),
 ('WR-118', 'Update the refund API notes', 'Published for the mobile team.', 'priya', HAND, 'Done', 0, '12:00', 0, 1, 'none', '10:15', [('Priya Nair', 0, '09:10', 'Update refund API notes for Dev.')]),
 ('WR-119', 'Renew the staging certificate', 'It expires at the weekend. A short job.', 'meera', 'Email', 'To do', 2, '12:00', 1, 1, 'none', None, [('Certificate alerts', -1, '08:00', 'The certificate for staging expires in 4 days.')]),
 ('WR-120', 'Find savings in cloud storage', 'Storage costs rose last month. List the five largest folders and who owns them.', 'meera', 'Slack', 'To do', 5, '17:00', 3, 4, 'none', None, [('Ananya Rao', -1, '17:05', 'Storage costs are up. Can you find the biggest causes this week?')]),
 ('WR-121', 'Test last night’s backup', 'Restored in 22 minutes with no missing records.', 'meera', 'Jira', 'Done', 0, '11:00', 0, 1, 'none', '09:30', [('Meera Iyer', 0, '09:30', 'Restore test passed. Closing.')]),
 ('WR-122', 'Build the refund screens', 'Everything except the final layout is done. Waiting for Arjun’s design.', 'kabir', 'Jira', 'In progress', 2, '17:00', 1, 5, 'indirect', None, [('Kabir Shah', -1, '10:20', 'Form logic is done. Layout still missing.')]),
 ('WR-123', 'Fix keyboard use on the sign-in page', 'People who do not use a mouse cannot reach the “Forgot password” link.', 'kabir', 'GitHub', 'To do', 3, '17:00', 2, 1.5, 'indirect', None, [('Accessibility check', -2, '09:00', 'Sign-in page: 1 link cannot be reached by keyboard.')]),
 ('WR-124', 'Fix the small-screen layout for 4.8.1', 'The one known issue in release 4.8.', 'dev', 'Jira', 'To do', 3, '17:00', 2, 2, 'none', None, [('Sana Qureshi', 0, '12:35', 'Button overlaps the total on screens under 360 pixels wide.')]),
 ('WR-125', 'Update the app store screenshots', 'Needed for the 4.8 submission.', 'dev', HAND, 'In progress', 1, '10:00', 0, 1.5, 'none', None, [('Dev Patel', 0, '10:05', 'Redo store screenshots for 4.8.')]),
 ('WR-126', 'Test the payment rollback', 'Can start once the rollback is approved and live.', 'sana', 'Slack', 'To do', 1, '10:00', 0, 1.5, 'indirect', None, [('Rohan Mehta', 0, '15:36', 'Sana, can you run the payment tests once this is out?')]),
 ('WR-127', 'Finish the release 4.8 checklist', '46 of 47 checks are done. The last one needs Ananya’s decision.', 'sana', 'Jira', 'In progress', 1, '10:30', 0, 1, 'none', None, [('Sana Qureshi', 0, '12:31', 'Checklist is complete apart from the known layout issue.')]),
 ('WR-128', 'Write test cases for refunds', 'Cover full, partial and repeated refunds.', 'sana', HAND, 'To do', 4, '17:00', 2, 3, 'none', None, [('Sana Qureshi', -1, '16:45', 'Draft refund test cases before Kabir finishes.')]),
 ('WR-129', 'Redesign the pricing page', 'Marketing review is this evening. This has taken all of Arjun’s time since yesterday.', 'arjun', 'Email', 'In progress', 0, '19:00', 0, 5, 'none', None, [('Marketing team', -2, '13:30', 'We need the new pricing page for tonight’s 7:00 PM review.')]),
 ('WR-130', 'Draw icons for the export feature', 'Three icons, if the feature goes ahead.', 'arjun', 'Slack', 'To do', 4, '17:00', 3, 1, 'none', None, [('Priya Nair', 0, '11:30', 'If we build export, I’ll need three icons. No rush.')]),
 ('WR-131', 'Prepare for one-to-one meetings', 'Notes for Kabir and Meera.', 'ananya', HAND, 'To do', 1, '11:30', 1, 1, 'none', None, [('Ananya Rao', 0, '08:45', 'Prepare notes for Kabir and Meera.')]),
 ('WR-132', 'Answer two leave requests', 'Arjun and Sana have asked for days off next month.', 'ananya', 'Email', 'To do', 2, '17:00', 1, .5, 'none', None, [('HR team', -1, '10:00', 'Two leave requests are waiting for your answer.')]),
]
for i, t, s, o, src, st, dd, dt, pd, h, imp, done, m in more:
    tasks.append([i, t, s, o, src, st, dd, dt, pd, h, imp, None, None, None, None, 0 if done else None, done])
    msgs += [[src, w, d, c, x, i] for w, d, c, x in m]
tasks.sort(key=lambda r: r[0]); msgs.sort(key=lambda r: (r[2], r[3], r[5]))
msgs = [[f'M-{n:03d}', *r] for n, r in enumerate(msgs, 1)]
IMPACT = {'outage': 'A customer cannot use it', 'some': 'Some customers affected', 'indirect': 'Indirect', 'none': 'None'}
for r in tasks: r[10] = IMPACT[r[10]]
email = {k: f'{k}@workradar.test' for k in P}
people = [[k, v['name'], email[k], v['role'], 'Manager' if k == 'ananya' else 'Team member', None if k == 'ananya' else 'ananya'] for k, v in P.items()]
events = [[*at(e['time']), e['text'], e['item'], e['kind']] for e in story['events']]

wb = Workbook()
F = 'Arial'; head = PatternFill('solid', fgColor='14171C')
def sheet(name, note, cols, rows):
    ws = wb.create_sheet(name)
    ws['A1'] = note; ws['A1'].font = Font(name=F, size=10, italic=True, color='565D68')
    for c, (h, w) in enumerate(cols, 1):
        x = ws.cell(2, c, h); x.font = Font(name=F, size=10, bold=True, color='FFFFFF'); x.fill = head; x.alignment = Alignment(vertical='center', wrap_text=True)
        ws.column_dimensions[L(c)].width = w
    for r, row in enumerate(rows, 3):
        for c, v in enumerate(row, 1):
            x = ws.cell(r, c, v); x.font = Font(name=F, size=10); x.alignment = Alignment(vertical='top', wrap_text=cols[c - 1][1] > 28)
    ws.freeze_panes = 'C3' if len(cols) > 6 else 'A3'; ws.auto_filter.ref = f'A2:{L(len(cols))}{len(rows) + 2}'; ws.row_dimensions[2].height = 30
    return ws
def choose(ws, col, options, last=300):
    v = DataValidation(type='list', formula1=options if options.startswith('=') else f'"{options}"', allow_blank=True); ws.add_data_validation(v); v.add(f'{col}3:{col}{last}')
days = 'Day counts from the demo day: 0 is today, -1 is yesterday, 1 is tomorrow. Times are 24-hour.'
ppl = sheet('People', 'Everyone who can sign in. Made-up people and addresses.', [('id', 11), ('name', 18), ('email', 28), ('job', 22), ('access', 14), ('manager', 11)], people)
choose(ppl, 'E', 'Manager,Team member')
m = sheet('Messages', 'What came in, and from where. ' + days, [('id', 9), ('source', 15), ('from', 20), ('day', 7), ('time', 8), ('message', 74), ('task', 10)], msgs)
choose(m, 'B', ','.join(order))
t = sheet('Tasks', 'One row for each piece of work. ' + days, [('id', 9), ('title', 42), ('summary', 58), ('owner', 10), ('source', 15), ('status', 12), ('due_day', 9), ('due_time', 9), ('planned_day', 10), ('hours', 8), ('customer_impact', 24), ('waiting_on', 11), ('blocked_day', 9), ('blocked_time', 9), ('decision_needed', 40), ('done_day', 8), ('done_time', 8)], tasks)
choose(t, 'D', "=People!$A$3:$A$40"); choose(t, 'E', ','.join(order)); choose(t, 'F', 'To do,In progress,Done'); choose(t, 'K', ','.join(IMPACT.values())); choose(t, 'L', "=People!$A$3:$A$40")
t.conditional_formatting.add('A3:Q300', FormulaRule(formula=['$F3="Done"'], font=Font(color='8A919C')))
sheet('Waiting', 'Who cannot move until a task is finished.', [('task', 10), ('person', 12)], waits)
sheet('Timeline', 'What happened today.', [('day', 7), ('time', 8), ('event', 60), ('task', 10), ('kind', 11)], events)

ov = wb.active; ov.title = 'Overview'
def put(c, v, **k): ov[c] = v; ov[c].font = Font(name=F, size=k.pop('size', 10), **k)
put('A1', 'WorkRadar demo data', size=16, bold=True)
put('A2', 'All people, customers and messages are made up. WorkRadar imports these sheets as if they came from the tools named in “source”.')
put('A3', 'To add work: fill in the next empty row in Tasks (example: row 3), then add its message in Messages with the same task id. Then run the import again.')
put('A5', 'Work by person', size=12, bold=True); put('G5', 'Messages by source', size=12, bold=True)
def hdr(row, col, names):
    for n, h in enumerate(names): x = ov.cell(row, col + n, h); x.font = Font(name=F, size=10, bold=True, color='FFFFFF'); x.fill = head
hdr(6, 1, ['Person', 'To do', 'In progress', 'Done', 'Open hours']); hdr(6, 7, ['Source', 'Messages'])
n = len(people)
for k in range(n + 1):
    r = 7 + k; none = k == n
    put(f'A{r}', 'No owner' if none else f'=People!B{3 + k}')
    crit = '""' if none else f'People!$A${3 + k}'
    for c, st in zip('BCD', ('To do', 'In progress', 'Done')):
        put(f'{c}{r}', f'=SUMPRODUCT((Tasks!$A$3:$A$300<>"")*(Tasks!$D$3:$D$300={crit})*(Tasks!$F$3:$F$300="{st}"))')
    put(f'E{r}', f'=SUMPRODUCT((Tasks!$A$3:$A$300<>"")*(Tasks!$D$3:$D$300={crit})*(Tasks!$F$3:$F$300<>"Done")*Tasks!$J$3:$J$300)'); ov[f'E{r}'].number_format = '0.0'
r = 8 + n; put(f'A{r}', 'Total', bold=True)
for c in 'BCDE': put(f'{c}{r}', f'=SUM({c}7:{c}{r - 1})', bold=True)
ov[f'E{r}'].number_format = '0.0'
for k, s in enumerate(order): put(f'G{7 + k}', s); put(f'H{7 + k}', f'=COUNTIF(Messages!$B$3:$B$300,G{7 + k})')
put(f'G{7 + len(order)}', 'Total', bold=True); put(f'H{7 + len(order)}', f'=SUM(H7:H{6 + len(order)})', bold=True)
for c, w in zip('ABCDEFGH', (20, 10, 13, 10, 13, 4, 18, 12)): ov.column_dimensions[c].width = w
ov.sheet_view.showGridLines = False
for ws in wb: ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True
wb.save(here / 'WorkRadar demo data.xlsx'); print(len(tasks), 'tasks', len(msgs), 'messages', len(waits), 'waits')
