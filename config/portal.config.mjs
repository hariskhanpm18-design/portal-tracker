// ─────────────────────────────────────────────────────────────────────────────
// Portal Tracker configuration — the one file to edit for realignment, dates,
// and coaching changes. Every change below is a one-line edit.
// ─────────────────────────────────────────────────────────────────────────────

export const SEASON = 2027; // the season transfers will play in (CFBD "year")
export const PRIOR_SEASON = 2026; // season used for prior stats / hometowns

// Portal calendar (verified Dec 2026: single 10-day FBS window, Jan 4–13, 2027).
export const PORTAL = {
  windowOpen: '2027-01-04',
  windowClose: '2027-01-13',
  // Players whose teams play on/after Jan 12 get 5 days after their final game.
  postseasonExtensionDays: 5,
  nationalChampionship: '2027-01-18',
  // "Active" period: the updater runs every 2 hours inside it, daily outside it.
  activeStart: '2026-12-01', // early coaching-change entries start appearing
  activeEnd: '2027-01-25', // covers the postseason extension
  // Committed players are shown as "Enrolled" after this date (spring semester).
  enrolledAfter: '2027-01-19',
};

// Extra calendar events shown on /calendar.
export const CALENDAR_EVENTS = [
  { date: '2026-12-02', label: 'Early signing period opens (high school)' },
  { date: '2027-01-04', label: 'FBS transfer window opens' },
  { date: '2027-01-13', label: 'FBS transfer window closes' },
  { date: '2027-01-18', label: 'CFP National Championship' },
  { date: '2027-01-23', label: 'Postseason extension ends (title-game teams)' },
];

// API safety: hard ceiling on CFBD calls per calendar month (free tier = 1,000).
export const API = {
  base: 'https://api.collegefootballdata.com',
  monthlyCap: 800,
  freeTierLimit: 1000,
  rosterRefreshDays: 7, // roster (hometowns) refetch cadence
  statsRefreshDays: 7, // prior-season stats refetch cadence
};

// P4 = power conferences, G6 = the rest of FBS tracked here.
export const CONFERENCES = [
  { slug: 'sec', name: 'SEC', tier: 'P4', teams: ['Alabama', 'Arkansas', 'Auburn', 'Florida', 'Georgia', 'Kentucky', 'LSU', 'Mississippi State', 'Missouri', 'Oklahoma', 'Ole Miss', 'South Carolina', 'Tennessee', 'Texas', 'Texas A&M', 'Vanderbilt'] },
  { slug: 'big-ten', name: 'Big Ten', tier: 'P4', teams: ['Illinois', 'Indiana', 'Iowa', 'Maryland', 'Michigan', 'Michigan State', 'Minnesota', 'Nebraska', 'Northwestern', 'Ohio State', 'Oregon', 'Penn State', 'Purdue', 'Rutgers', 'UCLA', 'USC', 'Washington', 'Wisconsin'] },
  { slug: 'big-12', name: 'Big 12', tier: 'P4', teams: ['Arizona', 'Arizona State', 'Baylor', 'BYU', 'Cincinnati', 'Colorado', 'Houston', 'Iowa State', 'Kansas', 'Kansas State', 'Oklahoma State', 'TCU', 'Texas Tech', 'UCF', 'Utah', 'West Virginia'] },
  { slug: 'acc', name: 'ACC', tier: 'P4', teams: ['Boston College', 'California', 'Clemson', 'Duke', 'Florida State', 'Georgia Tech', 'Louisville', 'Miami', 'NC State', 'North Carolina', 'Pittsburgh', 'SMU', 'Stanford', 'Syracuse', 'Virginia', 'Virginia Tech', 'Wake Forest'] },
  { slug: 'independent', name: 'Notre Dame (Ind.)', tier: 'P4', teams: ['Notre Dame'] },
  { slug: 'american', name: 'American', tier: 'G6', teams: ['Army', 'Charlotte', 'East Carolina', 'Florida Atlantic', 'Memphis', 'Navy', 'North Texas', 'Rice', 'South Florida', 'Temple', 'Tulane', 'Tulsa', 'UAB', 'UTSA'] },
  { slug: 'mountain-west', name: 'Mountain West', tier: 'G6', teams: ['Air Force', "Hawai'i", 'Nevada', 'New Mexico', 'North Dakota State', 'Northern Illinois', 'San José State', 'UNLV', 'UTEP', 'Wyoming'] },
  { slug: 'sun-belt', name: 'Sun Belt', tier: 'G6', teams: ['App State', 'Arkansas State', 'Coastal Carolina', 'Georgia Southern', 'Georgia State', 'James Madison', 'Louisiana', 'Louisiana Tech', 'Marshall', 'Old Dominion', 'South Alabama', 'Southern Miss', 'Troy', 'UL Monroe'] },
  { slug: 'mac', name: 'MAC', tier: 'G6', teams: ['Akron', 'Ball State', 'Bowling Green', 'Buffalo', 'Central Michigan', 'Eastern Michigan', 'Kent State', 'Miami (OH)', 'Ohio', 'Sacramento State', 'Toledo', 'UMass', 'Western Michigan'] },
  { slug: 'conference-usa', name: 'Conference USA', tier: 'G6', teams: ['Delaware', 'Florida International', 'Jacksonville State', 'Kennesaw State', 'Liberty', 'Middle Tennessee', 'Missouri State', 'New Mexico State', 'Sam Houston', 'Western Kentucky'] },
  { slug: 'pac-12', name: 'Pac-12', tier: 'G6', teams: ['Boise State', 'Colorado State', 'Fresno State', 'Oregon State', 'San Diego State', 'Texas State', 'Utah State', 'Washington State'] },
];

// Alternate spellings the API (or humans) may use → canonical name above.
export const TEAM_ALIASES = {
  'Miami (FL)': 'Miami', 'Miami FL': 'Miami', 'Miami (Ohio)': 'Miami (OH)', 'Pitt': 'Pittsburgh',
  'San Jose State': 'San José State', 'Hawaii': "Hawai'i", 'Appalachian State': 'App State',
  'Louisiana-Monroe': 'UL Monroe', 'Louisiana Monroe': 'UL Monroe', 'ULM': 'UL Monroe',
  'FIU': 'Florida International', 'Sam Houston State': 'Sam Houston', 'Massachusetts': 'UMass',
  'Southern Mississippi': 'Southern Miss', 'Mississippi': 'Ole Miss', 'Louisiana-Lafayette': 'Louisiana',
  'Central Florida': 'UCF', 'Brigham Young': 'BYU', 'North Carolina State': 'NC State',
  'Southern California': 'USC', 'Texas-San Antonio': 'UTSA', 'Sacramento St.': 'Sacramento State',
  'North Dakota St.': 'North Dakota State', 'Cal': 'California', 'FAU': 'Florida Atlantic',
};

// Head-coaching changes this cycle (verified against public trackers, Dec 11 2026).
// newCoach: null = search still open. Add/remove a line as hires are announced.
export const COACHING_CHANGES = {
  'Akron': { out: 'Joe Moorhead', newCoach: 'Tim Tyrrell' },
  'Arkansas State': { out: 'Butch Jones', newCoach: 'Colby Carthel' },
  'Baylor': { out: 'Dave Aranda', newCoach: 'Jeff Traylor' },
  'California': { out: 'Tosh Lupoi', newCoach: 'Ron Rivera' },
  'Cincinnati': { out: 'Scott Satterfield', newCoach: 'Jay Hill' },
  'Colorado State': { out: 'Jim Mora Jr.', newCoach: 'Brent Vigen' },
  'Eastern Michigan': { out: 'Chris Creighton', newCoach: 'Donte Williams' },
  'Florida Atlantic': { out: 'Zach Kittley', newCoach: 'Shannon Dawson' },
  'Florida State': { out: 'Mike Norvell', newCoach: 'Glenn Schumann' },
  'Louisiana Tech': { out: 'Sonny Cumbie', newCoach: null },
  'Maryland': { out: 'Mike Locksley', newCoach: 'Lance Taylor' },
  'Michigan': { out: 'Kyle Whittingham', newCoach: 'Jake Dickert' },
  'NC State': { out: 'Dave Doeren', newCoach: 'Philip Rivers' },
  'New Mexico': { out: 'Jason Eck', newCoach: null },
  'New Mexico State': { out: 'Tony Sanchez', newCoach: 'Philip Vigil' },
  'Northern Illinois': { out: 'Rob Harley (interim)', newCoach: 'Pete Rossomando' },
  'Sam Houston': { out: 'Phil Longo', newCoach: 'Matt Powledge' },
  'TCU': { out: 'Sonny Dykes', newCoach: 'Jason Eck' },
  'UL Monroe': { out: 'Bryant Vincent', newCoach: null },
  'UTEP': { out: 'Scotty Walden', newCoach: 'Bobby Petrino' },
  'UTSA': { out: 'Jeff Traylor', newCoach: 'Zach Kittley' },
  'Wake Forest': { out: 'Jake Dickert', newCoach: null },
  'Western Michigan': { out: 'Lance Taylor', newCoach: 'Brian Kelly' },
};

// Position groups (raw API positions → group shown on the site).
export const POSITION_GROUPS = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'EDGE', 'LB', 'CB', 'S', 'ST', 'ATH'];
export const POSITION_MAP = {
  QB: 'QB', PRO: 'QB', DUAL: 'QB', RB: 'RB', FB: 'RB', APB: 'RB', WR: 'WR', TE: 'TE',
  OL: 'OL', OT: 'OL', OG: 'OL', IOL: 'OL', C: 'OL', G: 'OL', T: 'OL',
  DL: 'DL', DT: 'DL', NT: 'DL', SDE: 'DL', DE: 'EDGE', EDGE: 'EDGE', WDE: 'EDGE', OLB: 'LB',
  LB: 'LB', ILB: 'LB', MLB: 'LB', CB: 'CB', DB: 'CB', S: 'S', SAF: 'S', FS: 'S', SS: 'S',
  K: 'ST', P: 'ST', LS: 'ST', PK: 'ST', ATH: 'ATH',
};
