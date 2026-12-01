// Frostline Garden — tuning and content data.
// One clear job: every number and name that defines the crops, the seasons
// and the win condition lives here, so balancing never touches the logic.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The garden is 5 columns by 5 beds. Each bed holds one crop at a time.
export const GRID_COLS = 5;
export const GRID_ROWS = 5;

// Win the sprint by harvesting this many crops before the first frost.
export const HARVEST_GOAL = 8;

// A season lasts this many days. Frost arrives on the first day of Winter.
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = DAYS_PER_SEASON * 4; // 28 days, Spring to Winter

// Water: the tank refills every morning, rain tops it up, watering spends it.
export const TANK_MAX = 12;
export const TANK_MORNING_REFILL = 9;
export const WATER_PER_BED = 1;

// Coins buy seeds. The player starts with enough for a first mixed planting.
export const START_COINS = 24;

// A rabbit that is ignored eats one ready crop after this many days.
export const RABBIT_PATIENCE_DAYS = 1;

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', leaf: '#a8e063', sky: '#bfe8ff' },
  { name: 'Summer', color: '#f2b705', leaf: '#ffd94d', sky: '#aee3ff' },
  { name: 'Autumn', color: '#e07840', leaf: '#f2a65a', sky: '#ffe3b3' },
  { name: 'Winter', color: '#7fb2d9', leaf: '#cfe8f5', sky: '#dfeef7' },
];

// Crops pay off on different schedules: fast radish for quick wins, slow
// pumpkin for the big basket. `best` names the season that grows it one day
// faster; `worst` names the season that grows it one day slower.
export const CROPS = {
  radish: {
    name: 'Radish', key: '1', days: 2, cost: 2, value: 5,
    best: 'Spring', worst: 'Winter',
    sprout: '#8ed081', leaf: '#3f9e4d', fruit: '#e14b6b',
    blurb: 'Fast & punchy',
  },
  lettuce: {
    name: 'Lettuce', key: '2', days: 3, cost: 3, value: 7,
    best: 'Spring', worst: 'Summer',
    sprout: '#a5d6a7', leaf: '#66bb6a', fruit: '#9ccc65',
    blurb: 'Crisp leaves',
  },
  carrot: {
    name: 'Carrot', key: '3', days: 4, cost: 4, value: 10,
    best: 'Autumn', worst: 'Spring',
    sprout: '#81c784', leaf: '#2e9e4f', fruit: '#ff8c2e',
    blurb: 'Sweet roots',
  },
  tomato: {
    name: 'Tomato', key: '4', days: 5, cost: 5, value: 14,
    best: 'Summer', worst: 'Autumn',
    sprout: '#7cc47f', leaf: '#2f8f46', fruit: '#e8382a',
    blurb: 'Sun-lover',
  },
  pumpkin: {
    name: 'Pumpkin', key: '5', days: 7, cost: 6, value: 22,
    best: 'Autumn', worst: 'Spring',
    sprout: '#8bc34a', leaf: '#33691e', fruit: '#ff7b1c',
    blurb: 'Slow giant',
  },
};

export const CROP_ORDER = ['radish', 'lettuce', 'carrot', 'tomato', 'pumpkin'];

// Tools the player picks from the bottom bar.
export const TOOLS = {
  seed: { name: 'Plant', hotkey: 'Q' },
  water: { name: 'Water Can', hotkey: 'W' },
  harvest: { name: 'Basket', hotkey: 'H' },
  scarecrow: { name: 'Scarecrow', hotkey: 'C' },
};
