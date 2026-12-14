import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlayers, compactRoster, compactStats, relevantRows } from '../lib/ingest.mjs';
import { teamInfo, positionGroup, playerValue, effectiveStatus } from '../lib/model.mjs';

const row = (o) => ({ season: 2027, firstName: 'Test', lastName: 'Player', position: 'QB', origin: 'Ohio State', destination: null, transferDate: '2027-01-04T10:00:00.000Z', rating: 0.9, stars: 4, eligibility: 'TBD', ...o });

test('team lookup handles aliases and tiers', () => {
  assert.equal(teamInfo('Miami (FL)').name, 'Miami');
  assert.equal(teamInfo('San Jose State').tier, 'G6');
  assert.equal(teamInfo('Notre Dame').tier, 'P4');
  assert.equal(teamInfo('Montana'), null);
});

test('positions and values', () => {
  assert.equal(positionGroup('OT'), 'OL');
  assert.equal(positionGroup('DE'), 'EDGE');
  assert.equal(positionGroup('weird'), 'ATH');
  assert.equal(playerValue({ rating: 0.9 }), 20);
  assert.equal(playerValue({ stars: 3 }), 11);
});

test('filters irrelevant rows (FCS to FCS)', () => {
  assert.equal(relevantRows([row({ origin: 'Montana', destination: 'Idaho' }), row({})]).length, 1);
});

test('first import creates entered + committed events', () => {
  const { players, events } = buildPlayers([row({}), row({ firstName: 'B', destination: 'Texas' })], { players: [], source: 'sample' }, { today: '2027-01-05', season: 2027 });
  assert.equal(players.length, 2);
  assert.equal(players[1].status, 'Committed');
  assert.equal(players[1].dateCommitted, null); // unknown on first import
  assert.equal(events.filter((e) => e.to === 'Committed').length, 1);
});

test('status changes, flips, and disappearances are logged', () => {
  const first = buildPlayers([row({}), row({ firstName: 'B', destination: 'Texas' }), row({ firstName: 'C' })], { players: [], source: 'sample' }, { today: '2027-01-05', season: 2027 });
  const prev = { players: first.players, source: 'cfbd' };
  const next = buildPlayers([row({ destination: 'Oregon' }), row({ firstName: 'B', destination: 'LSU' })], prev, { today: '2027-01-07', season: 2027 });
  const notes = next.events.map((e) => e.note);
  assert.ok(notes.includes('Committed to Oregon'));
  assert.ok(notes.includes('Flipped from Texas to LSU'));
  assert.ok(notes.some((n) => n.includes('withdrew')));
  const a = next.players.find((p) => p.firstName === 'Test');
  assert.equal(a.dateCommitted, '2027-01-07');
  assert.equal(next.players.find((p) => p.firstName === 'C').status, 'Withdrawn');
});

test('withdrawn eligibility maps to Withdrawn status', () => {
  const { players } = buildPlayers([row({ eligibility: 'Withdrawn' })], { players: [] }, { today: '2027-01-05', season: 2027 });
  assert.equal(players[0].status, 'Withdrawn');
});

test('roster/stats caches join by name + team', () => {
  const roster = compactRoster([{ firstName: 'Test', lastName: 'Player', team: 'Ohio State', homeCity: 'Akron', homeState: 'OH', year: 3 }]);
  const stats = compactStats([{ player: 'Test Player', team: 'Ohio State', category: 'passing', statType: 'YDS', stat: '2500' }]);
  const { players } = buildPlayers([row({})], { players: [] }, { roster, stats, today: '2027-01-05', season: 2027 });
  assert.equal(players[0].hometown, 'Akron, OH');
  assert.equal(players[0].eligibilityYears, 1);
  assert.equal(players[0].stats.passYds, 2500);
});

test('committed becomes enrolled after configured date', () => {
  assert.equal(effectiveStatus({ status: 'Committed' }, new Date('2027-02-01')), 'Enrolled');
  assert.equal(effectiveStatus({ status: 'Committed' }, new Date('2027-01-05')), 'Committed');
});
