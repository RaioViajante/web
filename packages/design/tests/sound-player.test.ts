// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HOVER_THROTTLE_MS } from "../sound/events";
import { getSoundPlayer, playSound } from "../sound/player";

let oscillators = 0;
let now = 0;
let reduced = false;

const param = () => ({
  value: 0,
  setValueAtTime: () => {},
  exponentialRampToValueAtTime: () => {},
});
const node = () => ({
  frequency: param(),
  gain: param(),
  connect: (next: unknown) => next,
  start: () => {},
  stop: () => {},
});

class FakeAudioContext {
  state = "running";
  currentTime = 0;
  destination = {};
  createGain = node;
  createOscillator() {
    oscillators++;
    return node();
  }
  close = async () => {};
}

/** How many notes a sound started. */
function notes(kind: string) {
  const before = oscillators;
  playSound(kind);
  return oscillators - before;
}

beforeEach(() => {
  reduced = false;
  now += 10_000;
  vi.stubGlobal("AudioContext", FakeAudioContext);
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
  vi.spyOn(performance, "now").mockImplementation(() => now);
  getSoundPlayer().setEnabled(true);
});

afterEach(() => {
  getSoundPlayer().setEnabled(false);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("skips the search selection under reduced motion, but not opening search", () => {
  expect(notes("hover")).toBe(1);
  now += HOVER_THROTTLE_MS;
  reduced = true;
  expect(notes("hover")).toBe(0);
  expect(notes("open")).toBe(2);
});

it("limits the search selection while an arrow key is held", () => {
  expect(notes("hover")).toBe(1);
  now += HOVER_THROTTLE_MS - 1;
  expect(notes("hover")).toBe(0);
  now += 1;
  expect(notes("hover")).toBe(1);
});

it("plays nothing while sound is off", () => {
  getSoundPlayer().setEnabled(false);
  expect(notes("open")).toBe(0);
});
