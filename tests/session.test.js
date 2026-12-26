import { describe, expect, it } from 'vitest';
import { home, resolve } from '../src/lib/routes.js';
import { signInProblem } from '../src/lib/session.jsx';

describe('which screen opens', () => {
  it('each person starts on their own home screen', () => {
    expect(resolve('', 'manager')).toBe('today');
    expect(resolve('', 'member')).toBe('work');
  });
  it('a member who opens a manager address goes to My work', () => {
    for (const page of ['today', 'feed', 'team', 'person-rohan']) expect(resolve(page, 'member')).toBe('work');
  });
  it('a manager who opens a member address goes to Today', () => {
    for (const page of ['work', 'planner']) expect(resolve(page, 'manager')).toBe('today');
  });
  it('shared screens open for both, and an unknown address goes home', () => {
    for (const access of ['manager', 'member']) {
      for (const page of ['search', 'connections', 'wr-101']) expect(resolve(page, access)).toBe(page);
      expect(resolve('nothing-here', access)).toBe(home(access));
    }
  });
});

describe('sign-in problems', () => {
  it('says plainly when the details are wrong', () => expect(signInProblem({ code: 'invalid_credentials', status: 400 })).toBe('That email or password is not right.'));
  it('does not blame the password when the connection failed', () => expect(signInProblem({ status: 0 })).toMatch(/connection/));
});
