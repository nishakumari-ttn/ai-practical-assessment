import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  assertValidTransition,
  getAllowedTransitions,
  isTerminalStatus,
  isTicketStatus,
  isValidTransition,
  TransitionValidationError,
  validateTransition,
} from './stateMachine.js';
import type { TicketStatus } from '../models/enums.js';

const VALID_TRANSITIONS: Array<[TicketStatus, TicketStatus]> = [
  ['Open', 'In Progress'],
  ['In Progress', 'Resolved'],
  ['Resolved', 'Closed'],
  ['Open', 'Cancelled'],
  ['In Progress', 'Cancelled'],
];

const INVALID_TRANSITIONS: Array<[TicketStatus, TicketStatus]> = [
  ['Open', 'Resolved'],
  ['Open', 'Closed'],
  ['In Progress', 'Open'],
  ['In Progress', 'Closed'],
  ['Resolved', 'Open'],
  ['Resolved', 'In Progress'],
  ['Resolved', 'Cancelled'],
  ['Closed', 'Open'],
  ['Closed', 'In Progress'],
  ['Closed', 'Resolved'],
  ['Closed', 'Closed'],
  ['Closed', 'Cancelled'],
  ['Cancelled', 'Open'],
  ['Cancelled', 'In Progress'],
  ['Cancelled', 'Resolved'],
  ['Cancelled', 'Closed'],
  ['Cancelled', 'Cancelled'],
  ['Open', 'Open'],
  ['In Progress', 'In Progress'],
  ['Resolved', 'Resolved'],
];

describe('ticket state machine — spec §5.2 valid transitions (AC-005)', () => {
  for (const [from, to] of VALID_TRANSITIONS) {
    it(`accepts ${from} → ${to}`, () => {
      assert.equal(isValidTransition(from, to), true);

      const result = validateTransition(from, to);
      assert.equal(result.valid, true);
      assert.equal(result.from, from);
      assert.equal(result.to, to);
      assert.equal(result.reason, undefined);
    });
  }
});

describe('ticket state machine — spec §5.3 invalid transitions (AC-006)', () => {
  for (const [from, to] of INVALID_TRANSITIONS) {
    it(`rejects ${from} → ${to}`, () => {
      assert.equal(isValidTransition(from, to), false);

      const result = validateTransition(from, to);
      assert.equal(result.valid, false);
      assert.equal(result.from, from);
      assert.equal(result.to, to);
      assert.match(result.reason ?? '', /.+/);
    });
  }
});

describe('ticket state machine — terminal states', () => {
  it('identifies Closed and Cancelled as terminal', () => {
    assert.equal(isTerminalStatus('Closed'), true);
    assert.equal(isTerminalStatus('Cancelled'), true);
    assert.equal(isTerminalStatus('Open'), false);
  });

  it('returns no allowed targets from terminal states', () => {
    assert.deepEqual(getAllowedTransitions('Closed'), []);
    assert.deepEqual(getAllowedTransitions('Cancelled'), []);
  });
});

describe('ticket state machine — unknown status values', () => {
  it('rejects unknown from status', () => {
    const result = validateTransition('Invalid', 'Open');
    assert.equal(result.valid, false);
    assert.match(result.reason ?? '', /Unknown status value: Invalid/);
  });

  it('rejects unknown to status', () => {
    const result = validateTransition('Open', 'Reopened');
    assert.equal(result.valid, false);
    assert.match(result.reason ?? '', /Unknown status value: Reopened/);
    assert.deepEqual(result.allowedTargets, ['In Progress', 'Cancelled']);
  });

  it('guards runtime status values', () => {
    assert.equal(isTicketStatus('Open'), true);
    assert.equal(isTicketStatus('In Progress'), true);
    assert.equal(isTicketStatus('NotAStatus'), false);
  });
});

describe('ticket state machine — assertValidTransition', () => {
  it('returns result for valid transition', () => {
    const result = assertValidTransition('Open', 'In Progress');
    assert.equal(result.valid, true);
  });

  it('throws TransitionValidationError for invalid transition', () => {
    assert.throws(
      () => assertValidTransition('Open', 'Closed'),
      (error: unknown) => {
        assert.ok(error instanceof TransitionValidationError);
        assert.equal(error.result.valid, false);
        assert.match(error.result.reason ?? '', /not allowed/);
        return true;
      },
    );
  });
});
