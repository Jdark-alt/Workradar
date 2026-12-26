// Which screens each kind of person can open. The database decides what data they get; this only picks the screen.
const MANAGER = /^(today|feed|team|person-[a-z0-9-]+)$/;
const MEMBER = /^(work|planner)$/;
const BOTH = /^(search|connections|wr-\d+)$/;

export const home = (access) => (access === 'manager' ? 'today' : 'work');

// The screen to show for an address. Anything the person cannot open sends them home.
export function resolve(page, access) {
  const own = access === 'manager' ? MANAGER : MEMBER;
  return own.test(page) || BOTH.test(page) ? page : home(access);
}
