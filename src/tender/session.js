/* What this visit has done so far. The worlds are not alone: what happens in one turns up in another.
   Kept for the tab only, and sent nowhere. */

const KEY = 'pg-tender';
const fresh = () => ({
  spent: [],            // one entry a second: where that second was spent
  price: 1,             // what Inflation has got up to; the Black market charges by it
  phrase: '',           // what was last coined, in Coin a phrase
  cutting: false,       // a leaf was stolen from the money plant
  penny: { legs: 0, loose: false },    // Penny, once she looks after herself
  bad: { seen: 0, last: '' },          // the bad penny
  coins: 0,             // coins spent, dropped, thrown or lost, anywhere
  seen: {},             // worlds visited
});

let box = null;
export const session = {
  get all() {
    if (box) return box;
    box = fresh(); try { box = { ...box, ...JSON.parse(sessionStorage.getItem(KEY) || '{}') }; } catch (e) { /* storage off: it lasts as long as the page */ }
    return box;
  },
  get(name) { return this.all[name]; },
  set(name, value) { this.all[name] = value; this.keep(); return value; },
  add(name, by = 1) { return this.set(name, (Number(this.all[name]) || 0) + by); },
  second(where) { const s = this.all.spent; if (s.length < 5400) s.push(where); if (s.length % 5 === 0) this.keep(); },
  keep() { try { sessionStorage.setItem(KEY, JSON.stringify(this.all)); } catch (e) { /* as above */ } },
};
