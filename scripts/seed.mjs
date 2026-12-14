// Generates realistic SAMPLE data (fictional players) so the site works before
// the CFBD API key is added. Every record is flagged sample: true and the site
// shows a "Sample data" banner until real data replaces it.
import { writeFileSync, mkdirSync } from 'node:fs';
import { ALL_TEAMS, slugify, positionGroup } from '../lib/model.mjs';
import { SEASON } from '../config/portal.config.mjs';

const N = Number(process.env.SEED_COUNT || 820);
const REF = new Date(process.env.SEED_DATE || new Date().toISOString().slice(0, 10) + 'T12:00:00Z');

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rand = mulberry32(20270104);
const pick = (a) => a[Math.floor(rand() * a.length)];
const weighted = (pairs) => { const tot = pairs.reduce((a, [, w]) => a + w, 0); let r = rand() * tot; for (const [v, w] of pairs) { if ((r -= w) <= 0) return v; } return pairs[0][0]; };

const FIRST = ['Jaylen', 'Marcus', 'Tyler', 'Caleb', 'Devin', 'Jordan', 'Isaiah', 'Brandon', 'Elijah', 'Cameron', 'Malik', 'Xavier', 'Darius', 'Trey', 'Austin', 'Mason', 'Logan', 'Jalen', 'Andre', 'Bryce', 'Cole', 'Dante', 'Ethan', 'Gavin', 'Hunter', 'Jace', 'Kendall', 'Landon', 'Micah', 'Nolan', 'Owen', 'Quentin', 'Reggie', 'Silas', 'Tavion', 'Ty', 'Zion', 'Amari', 'Kobe', 'DeShawn', 'Tre', 'Carson', 'Drew', 'Kyren', 'Jamari', 'Corey', 'Luke', 'Grant', 'Sam', 'Wyatt', 'Keon', 'Rashad', 'Omar', 'Desmond', 'Jabari', 'Kam', 'Maurice', 'Nate', 'Parker', 'Rylan'];
const LAST = ['Johnson', 'Williams', 'Brown', 'Jackson', 'Davis', 'Harris', 'Robinson', 'Walker', 'Thompson', 'Mitchell', 'Carter', 'Brooks', 'Coleman', 'Fields', 'Greene', 'Hayes', 'Holloway', 'Jenkins', 'Kirby', 'Lattimore', 'McCray', 'Nash', 'Owens', 'Pruitt', 'Quarles', 'Redd', 'Simmons', 'Tolbert', 'Underwood', 'Vance', 'Whitfield', 'Yarbrough', 'Ashford', 'Battle', 'Crenshaw', 'Dorsey', 'Ellison', 'Fowler', 'Gaines', 'Hollins', 'Ingram', 'Jeter', 'Kessler', 'Langford', 'Merritt', 'Norwood', 'Oakes', 'Pettaway', 'Rhodes', 'Sutton', 'Tillman', 'Upshaw', 'Vickers', 'Winfield', 'Banks', 'Calloway', 'Dukes', 'Easley', 'Ford', 'Gholston'];
const TOWNS = ['Houston, TX', 'Atlanta, GA', 'Miami, FL', 'Dallas, TX', 'Tampa, FL', 'Charlotte, NC', 'New Orleans, LA', 'Birmingham, AL', 'Memphis, TN', 'Columbus, OH', 'Detroit, MI', 'Chicago, IL', 'Los Angeles, CA', 'Phoenix, AZ', 'Las Vegas, NV', 'Denver, CO', 'Seattle, WA', 'Sacramento, CA', 'Jacksonville, FL', 'Baton Rouge, LA', 'Jackson, MS', 'Mobile, AL', 'Nashville, TN', 'Louisville, KY', 'Cincinnati, OH', 'Pittsburgh, PA', 'Philadelphia, PA', 'Newark, NJ', 'Baltimore, MD', 'Richmond, VA', 'Columbia, SC', 'Savannah, GA', 'Orlando, FL', 'San Antonio, TX', 'Austin, TX', 'Oklahoma City, OK', 'Tulsa, OK', 'Kansas City, MO', 'St. Louis, MO', 'Omaha, NE', 'Salt Lake City, UT', 'Boise, ID', 'Fresno, CA', 'San Diego, CA', 'Honolulu, HI', 'Shreveport, LA', 'Little Rock, AR', 'Fort Lauderdale, FL', 'Indianapolis, IN', 'Milwaukee, WI'];
const OTHER = ['Montana', 'South Dakota State', 'Villanova', 'Furman', 'Idaho', 'UC Davis', 'Southern Utah', 'Tennessee State', 'Jackson State', 'Eastern Washington', 'Youngstown State', 'Richmond', 'UConn', 'Lamar', 'Abilene Christian', 'Mercer', 'Holy Cross', 'Incarnate Word', 'Chattanooga', 'Weber State'];
const POS = [['QB', 8], ['RB', 9], ['WR', 15], ['TE', 6], ['OT', 7], ['IOL', 8], ['DL', 10], ['EDGE', 8], ['LB', 9], ['CB', 11], ['S', 8], ['K', 1.5], ['P', 1], ['ATH', 2]];

const P4 = ALL_TEAMS.filter((t) => t.tier === 'P4').map((t) => t.name);
const G6 = ALL_TEAMS.filter((t) => t.tier === 'G6').map((t) => t.name);
const day = (offset) => new Date(REF.getTime() - offset * 86400000).toISOString().slice(0, 10);

function statsFor(pos, rand) {
  const g = positionGroup(pos);
  const r = (a, b) => Math.round(a + rand() * (b - a));
  if (g === 'QB') { const att = r(40, 420); return { games: r(4, 13), passYds: Math.round(att * (6 + rand() * 3)), passTD: r(1, Math.max(2, Math.round(att / 14))), int: r(0, 12), compPct: +(55 + rand() * 14).toFixed(1) }; }
  if (g === 'RB') { const car = r(20, 230); return { games: r(5, 13), rushYds: Math.round(car * (3.8 + rand() * 2.2)), rushTD: r(0, 14), rec: r(0, 30) }; }
  if (g === 'WR' || g === 'TE') { const rec = r(3, 75); return { games: r(5, 13), rec, recYds: Math.round(rec * (9 + rand() * 7)), recTD: r(0, 10) }; }
  if (['DL', 'EDGE', 'LB'].includes(g)) return { games: r(5, 13), tackles: r(8, 95), tfl: +(rand() * 14).toFixed(1), sacks: +(rand() * (g === 'EDGE' ? 10 : 5)).toFixed(1) };
  if (['CB', 'S'].includes(g)) return { games: r(5, 13), tackles: r(8, 70), int: r(0, 5), pbu: r(0, 13) };
  if (g === 'OL') return { games: r(4, 13), starts: r(0, 13) };
  return null;
}

const used = new Set();
const players = [];
const changelog = [];
for (let i = 0; i < N; i++) {
  let first, last, id;
  const fromP4 = rand() < 0.55;
  const origin = rand() < 0.06 ? pick(OTHER) : fromP4 ? pick(P4) : pick(G6);
  do { first = pick(FIRST); last = pick(LAST); id = slugify(`${first} ${last} ${origin}`); } while (used.has(id));
  used.add(id);
  const position = weighted(POS);
  const stars = weighted([[5, 2], [4, 18], [3, 55], [2, 25]]);
  const rating = { 5: 0.95, 4: 0.88, 3: 0.83, 2: 0.79 }[stars] + rand() * 0.035;
  const enteredOffset = Math.floor(rand() * 24);
  const status = weighted([['Intends to enter', 10], ['Entered', 44], ['Committed', 40], ['Withdrawn', 4], ['Enrolled', 2]]);
  let destination = null; let dateCommitted = null;
  if (status === 'Committed' || status === 'Enrolled') {
    // Better players more often move up; most G6 players stay G6.
    const upChance = fromP4 ? 0.72 : stars >= 4 ? 0.6 : 0.28;
    let d; do { d = rand() < 0.04 ? pick(OTHER) : rand() < upChance ? pick(P4) : pick(G6); } while (d === origin);
    destination = d;
    dateCommitted = day(Math.max(0, enteredOffset - 1 - Math.floor(rand() * Math.max(1, enteredOffset))));
  }
  const dateEntered = day(enteredOffset);
  const p = {
    id, slug: id, name: `${first} ${last}`, firstName: first, lastName: last, position,
    eligibilityYears: weighted([[1, 40], [2, 30], [3, 22], [4, 8]]),
    hometown: pick(TOWNS), origin, destination, status, stars, rating: +rating.toFixed(4),
    transferEligibility: status === 'Withdrawn' ? 'Withdrawn' : 'Immediate',
    dateEntered: status === 'Intends to enter' ? null : dateEntered,
    dateAnnounced: dateEntered,
    dateCommitted, stats: statsFor(position, rand), season: SEASON, sample: true,
  };
  players.push(p);
  changelog.push({ id, date: dateEntered, type: 'status', to: status === 'Intends to enter' ? 'Intends to enter' : 'Entered', note: status === 'Intends to enter' ? `Announced intent to enter the portal from ${origin}` : `Entered the portal from ${origin}` });
  if (status === 'Withdrawn') changelog.push({ id, date: day(Math.max(0, enteredOffset - 3)), type: 'status', from: 'Entered', to: 'Withdrawn', note: `Withdrew from the portal and returned to ${origin}` });
  if (destination) changelog.push({ id, date: dateCommitted, type: 'status', from: 'Entered', to: 'Committed', note: `Committed to ${destination}` });
  if (status === 'Enrolled') changelog.push({ id, date: day(0), type: 'status', from: 'Committed', to: 'Enrolled', note: `Enrolled at ${destination}` });
}

mkdirSync('data', { recursive: true });
writeFileSync('data/transfers.json', JSON.stringify({ season: SEASON, players }, null, 0));
writeFileSync('data/changelog.json', JSON.stringify(changelog.sort((a, b) => a.date.localeCompare(b.date)), null, 0));
writeFileSync('data/meta.json', JSON.stringify({ source: 'sample', season: SEASON, lastUpdated: REF.toISOString(), lastChecked: REF.toISOString(), lastError: null, apiConnected: false, count: players.length }, null, 2));
console.log(`Seeded ${players.length} sample players`);
