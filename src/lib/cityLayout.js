// Where a city's name and disease cubes go when the default (name below,
// cubes to the right) would cover a neighbour. Found by measuring the board
// in three themes at three window sizes and searching for the placement with
// the least overlap, moving as few cities as possible.
//   label: below | above | left | right      cubes: right | left | above

export const CITY_LAYOUT = {
  "Algiers": { label: "below", cubes: "left" },
  "Atlanta": { label: "below", cubes: "left" },
  "Baghdad": { label: "left", cubes: "right" },
  "Bangkok": { label: "below", cubes: "left" },
  "Chennai": { label: "below", cubes: "above" },
  "Chicago": { label: "above", cubes: "right" },
  "Jakarta": { label: "below", cubes: "above" },
  "Karachi": { label: "below", cubes: "above" },
  "Khartoum": { label: "below", cubes: "above" },
  "Kolkata": { label: "below", cubes: "above" },
  "London": { label: "below", cubes: "above" },
  "Madrid": { label: "below", cubes: "left" },
  "Manila": { label: "above", cubes: "right" },
  "New York": { label: "above", cubes: "right" },
  "Paris": { label: "below", cubes: "left" },
  "Riyadh": { label: "below", cubes: "above" },
  "San Francisco": { label: "left", cubes: "right" },
  "Tel Aviv": { label: "below", cubes: "left" },
  "Sao Paolo": { label: "above", cubes: "right" },
  "Taipei": { label: "above", cubes: "right" },
  "st. Petersburg": { label: "above", cubes: "right" },
};

export const cityLayout = (name) => CITY_LAYOUT[name] ?? { label: "below", cubes: "right" };

// Where the pawns of a city stand, first to last: the sides that cover the
// fewest names, cubes and cities, found by measuring the board the same way
// (three themes, three window sizes). Cities not listed: top, right, bottom, left.
export const PAWN_SIDES = {
  "Algiers": ["right", "top", "left", "bottom"],
  "Atlanta": ["right", "top", "left", "bottom"],
  "Baghdad": ["top", "bottom", "right", "left"],
  "Bangkok": ["top", "right", "left", "bottom"],
  "Beijing": ["left", "top", "bottom", "right"],
  "Bogota": ["left", "top", "right", "bottom"],
  "Buenos Aires": ["top", "left", "right", "bottom"],
  "Cairo": ["top", "left", "right", "bottom"],          // old games still have Cairo
  "Tel Aviv": ["right", "left", "bottom", "top"],
  "Chennai": ["left", "right", "top", "bottom"],
  "Chicago": ["bottom", "left", "right", "top"],
  "Delhi": ["top", "left", "right", "bottom"],
  "Essen": ["top", "left", "right", "bottom"],
  "Ho Chi Minh City": ["left", "top", "right", "bottom"],
  "Hong Kong": ["top", "left", "right", "bottom"],
  "Istanbul": ["left", "top", "right", "bottom"],
  "Jakarta": ["left", "top", "right", "bottom"],
  "Johannesburg": ["top", "left", "right", "bottom"],
  "Karachi": ["right", "left", "top", "bottom"],
  "Khartoum": ["left", "right", "top", "bottom"],
  "Kinshasa": ["left", "top", "right", "bottom"],
  "Kolkata": ["left", "right", "bottom", "top"],
  "Lagos": ["top", "left", "right", "bottom"],
  "Lima": ["top", "left", "right", "bottom"],
  "London": ["right", "left", "top", "bottom"],
  "Los Angeles": ["top", "left", "right", "bottom"],
  "Madrid": ["right", "top", "left", "bottom"],
  "Manila": ["bottom", "left", "right", "top"],
  "Mexico City": ["left", "top", "right", "bottom"],
  "Miami": ["left", "top", "right", "bottom"],
  "Milan": ["left", "top", "right", "bottom"],
  "Montreal": ["top", "left", "right", "bottom"],
  "Moscow": ["top", "left", "right", "bottom"],
  "Mumbai": ["top", "left", "right", "bottom"],
  "New York": ["bottom", "left", "right", "top"],
  "Osaka": ["top", "right", "left", "bottom"],
  "Paris": ["top", "right", "left", "bottom"],
  "Riyadh": ["left", "right", "top", "bottom"],
  "San Francisco": ["top", "bottom", "right", "left"],
  "Santiago": ["left", "top", "right", "bottom"],
  "Sao Paolo": ["left", "bottom", "right", "top"],
  "Seoul": ["top", "bottom", "left", "right"],
  "Shanghai": ["top", "left", "right", "bottom"],
  "Sydney": ["top", "left", "right", "bottom"],
  "Taipei": ["left", "bottom", "right", "top"],
  "Tehran": ["top", "left", "bottom", "right"],
  "Tokyo": ["top", "right", "left", "bottom"],
  "Washington": ["left", "top", "bottom", "right"],
  "st. Petersburg": ["bottom", "left", "right", "top"],
};

export const pawnSides = (name) => PAWN_SIDES[name] ?? ["top", "right", "bottom", "left"];
