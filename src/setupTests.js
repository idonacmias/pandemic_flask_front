// Jest setup (react-scripts loads this file before every test).
import "@testing-library/jest-dom";

// jsdom has no layout: the stage and the routes measure themselves with these.
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
if (!window.matchMedia) {
  window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {} });
}
