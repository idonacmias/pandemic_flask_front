import { nearestInDirection } from "./mapNav.js";

const points = {
  Center: { x: 50, y: 50 },
  East: { x: 60, y: 52 },
  FarEast: { x: 90, y: 50 },
  NorthEast: { x: 58, y: 30 },
  South: { x: 49, y: 70 },
  West: { x: 30, y: 50 },
};

test("picks the nearest city that is roughly in that direction", () => {
  expect(nearestInDirection(points, "Center", "ArrowRight")).toBe("East");
  expect(nearestInDirection(points, "Center", "ArrowLeft")).toBe("West");
  expect(nearestInDirection(points, "Center", "ArrowDown")).toBe("South");
  expect(nearestInDirection(points, "Center", "ArrowUp")).toBe("NorthEast");
});

test("nothing in that direction, or not an arrow key", () => {
  expect(nearestInDirection(points, "FarEast", "ArrowRight")).toBeNull();
  expect(nearestInDirection(points, "Center", "Enter")).toBeNull();
  expect(nearestInDirection(points, "Nowhere", "ArrowUp")).toBeNull();
});
