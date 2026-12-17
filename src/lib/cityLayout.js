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
  "Sao Paolo": { label: "above", cubes: "right" },
  "Taipei": { label: "above", cubes: "right" },
  "st. Petersburg": { label: "above", cubes: "right" },
};

export const cityLayout = (name) => CITY_LAYOUT[name] ?? { label: "below", cubes: "right" };
