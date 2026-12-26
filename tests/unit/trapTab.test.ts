import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { trapTab } from "@/lib/trapTab";

/** Tiruan DOM secukupnya: `at` adalah urutannya di halaman. */
type Fake = { at: number; tabIndex: number; shown: boolean; inert: boolean };
const focus: { on: Fake | null } = { on: null };
const element = (at: number, { tabIndex = 0, shown = true, inert = false } = {}) => ({
  ...{ at, tabIndex, shown, inert },
  focus() {
    focus.on = this;
  },
  getClientRects: () => (shown ? [{}] : []),
  closest: () => (inert ? {} : null),
  compareDocumentPosition: (other: Fake) => (other.at > at ? 4 : other.at < at ? 2 : 0),
});

const box = element(10, { tabIndex: -1 });
const [first, middle, last] = [element(11), element(12), element(13)];
const outside = element(1);
const area = (...items: Fake[]) =>
  ({
    querySelectorAll: () => items,
    contains: (other: Fake | null) => !!other && other.at >= 10 && other.at < 20,
  }) as unknown as HTMLElement;

/** Menekan Tab. Hasilnya: apakah diambil alih, dan di mana fokusnya sesudahnya. */
function press(from: Fake | null, shiftKey: boolean, target = area(first, middle, last)) {
  focus.on = from;
  let taken = false;
  const event = { key: "Tab", shiftKey, preventDefault: () => (taken = true) };
  trapTab(event as unknown as KeyboardEvent, target);
  return { taken, on: focus.on };
}

beforeEach(() => {
  Object.assign(globalThis, {
    Node: { DOCUMENT_POSITION_PRECEDING: 2, DOCUMENT_POSITION_FOLLOWING: 4 },
    document: {
      get activeElement() {
        return focus.on;
      },
    },
  });
});
afterEach(() => {
  Reflect.deleteProperty(globalThis, "Node");
  Reflect.deleteProperty(globalThis, "document");
});

test("Tab berputar dari ujung ke ujung, di tengah dibiarkan ke browser", () => {
  assert.deepEqual(press(last, false), { taken: true, on: first });
  assert.deepEqual(press(first, true), { taken: true, on: last });
  assert.deepEqual(press(middle, false), { taken: false, on: middle });
  assert.deepEqual(press(middle, true), { taken: false, on: middle });
});

test("Fokus di luar, di badan halaman, atau di kotaknya sendiri tetap dibawa ke dalam", () => {
  for (const from of [outside, null]) {
    assert.deepEqual(press(from, false), { taken: true, on: first });
    assert.deepEqual(press(from, true), { taken: true, on: last });
  }
  assert.deepEqual(press(box, false), { taken: false, on: box });
  assert.deepEqual(press(box, true), { taken: true, on: last });
});

test("Tombol yang tersembunyi atau bertabIndex -1 dilewati", () => {
  const hidden = element(14, { shown: false });
  const skipped = element(15, { tabIndex: -1 });
  const items = area(first, middle, last, hidden, skipped);
  assert.deepEqual(press(last, false, items), { taken: true, on: first });
  assert.deepEqual(press(first, true, items), { taken: true, on: last });
});

test("Tombol yang tertutup lembar (inert) dilewati", () => {
  const covered = element(10.5, { inert: true });
  const below = element(14, { inert: true });
  const items = area(covered, first, last, below);
  assert.deepEqual(press(null, false, items), { taken: true, on: first });
  assert.deepEqual(press(last, false, items), { taken: true, on: first });
  assert.deepEqual(press(first, true, items), { taken: true, on: last });
});

test("Tombol lain dan kotak yang kosong tidak disentuh", () => {
  focus.on = last;
  trapTab({ key: "Enter" } as KeyboardEvent, area(first));
  assert.equal(focus.on, last);
  assert.deepEqual(press(outside, false, area()), { taken: false, on: outside });
});
