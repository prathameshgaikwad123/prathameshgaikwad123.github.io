/* An outdoor unit taken apart. Each kind of work inside it has its own page on
   the site; `text` is what that page has to explain, `file` its capture. In the
   order they are visited. `key` names the part in src/voepl/unit.js. */
export const WORK = [
    { key: 'sheet', name: 'Sheet metal', page: 'sheet-metal-shop', file: 'sheet-metal', text: 'The frame, base and back. The page covers the presses, laser cutting and CNC bending behind them.' },
    { key: 'coat', name: 'Powder coating', page: 'powder-coating', file: 'powder-coating', text: 'The finish on the cover. The page explains how raw metal is cleaned, coated and baked.' },
    { key: 'fan', name: 'Plastic moulding', page: 'plastic-moulding-shop', file: 'plastic-moulding', text: 'The fan. The page covers moulding machines from 86 to 1,300 tonnes.' },
    { key: 'coil', name: 'Heat exchangers', page: 'heat-exchangers', file: 'heat-exchangers', text: 'The finned coil. The page starts by explaining what a heat exchanger does, for readers who are not engineers.' },
    { key: 'pipes', name: 'Copper tubing', page: 'copper-tubing-system', file: 'copper-tubing', text: 'The pipes. The page covers bending, cutting, brazing and testing.' },
    { key: 'board', name: 'Electronics', page: 'electronics-manufacturing-services', file: 'electronics', text: 'The control board. This is where the company began, so the page tells that story too.' },
    { key: 'wires', name: 'Wire harnessing', page: 'wire-harnessing', file: 'wire-harnessing', text: 'The cables. The page lists each step, from cutting the wire to crimping its ends.' },
];

/* The stops: the whole unit, each part, then the pages. LEGS is how much of the
   scroll lies between one and the next. */
export const LAST = WORK.length + 1;
export const LEGS = [1.45, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 1.2];

/* Where a stop is along the scroll, 0 to 1. */
export const stopAt = (i) => LEGS.slice(0, i).reduce((a, b) => a + b, 0) / LEGS.reduce((a, b) => a + b, 0);

/* The menu of www.voepl.com, as it stands. */
export const MENU = [
    ['Company', ['Our Purpose', 'Our Locations', 'Leadership', 'Sustainability', 'Quality Labs & Certifications']],
    ['Our Products & Services', ['Products', 'Services']],
    ['Our Group', ['Virtuoso Polymers', 'Virtuoso Compressors', 'YLP Solutions']],
    ['R&D', ['Research & Development', 'Testing & Validation']],
    ['On their own', ['About', 'Investors', 'Careers', 'News', 'Contact us']],
];
