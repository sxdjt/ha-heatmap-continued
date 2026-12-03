'use strict';

/*
    Row-title column sized to its labels (#24): the hidden sizer in the corner cell, the
    measured column width and gutter, the places that used the fixed 50/52px, and the
    fixed-height horizontal labels that sat at the left edge of the column.
*/

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCard } = require('./helpers/load-card.js');
const { fakeHass, hourlyRows, settle, markup } = require('./helpers/fixtures.js');

const { HeatmapCard, vm_global } = loadCard();

const ATTRS = { state_class: 'measurement', friendly_name: 'Sensor A', unit_of_measurement: 'W' };
const count = (text, pattern) => (text.match(pattern) ?? []).length;
const plain = (value) => JSON.parse(JSON.stringify(value));
const day = (date) => ({ date, vals: Array.from({ length: 24 }, (_, i) => i) });

// A card whose first fetch has been answered with 6 hourly rows.
async function loadedCard(config = {}) {
    const hass = fakeHass({ 'sensor.a': { state: '1', attributes: ATTRS } });
    hass.localize = () => '';
    const card = new HeatmapCard();
    card.setConfig({ entity: 'sensor.a', ...config });
    card.hass = hass;
    card.connectedCallback();
    hass.requests[0].resolve({ 'sensor.a': hourlyRows((i) => i * 10, 6) });
    await settle();
    card.meta.data = { min: 0, max: 50 };
    return card;
}

const sizer_lines = (text) => Array.from(
    text.match(/<div class="hm-row-sizer" aria-hidden="true">([\s\S]*?)<\/div>\s*<\/th>/)[1]
        .matchAll(/<div>([^<]*)<\/div>/g), (m) => m[1]);

/* --- labels --------------------------------------------------------------------------- */

test('horizontal: the sizer holds every time label once, not the corner label', async () => {
    const card = await loadedCard({ orientation: 'horizontal' });
    card.grid = [day('a'), day('b')];
    const labels = card.row_title_labels(true);
    assert.equal(labels.length, 24);
    assert.equal(labels[0], '00');
    assert.equal(labels[23], '23');
    assert.ok(!labels.includes('Time'));
    // Every label, whatever the stride: the column must not change width with height.
    card.grid_height = 60;
    assert.equal(sizer_lines(markup(card.render())).length, 24);
});

test('vertical: the sizer holds the dates and the corner label', async () => {
    const card = await loadedCard();
    const labels = card.row_title_labels(false);
    assert.deepEqual(plain(labels), [...card.grid.map((entry) => entry.date), 'Date']);
});

test('12-hour labels and daily weekdays go in the sizer as drawn', async () => {
    const twelve = await loadedCard({ orientation: 'horizontal' });
    twelve.myhass.locale = { time_format: '12' };
    twelve.grid = [day('a')];
    assert.ok(twelve.row_title_labels(true).includes('12 AM'));
    const daily = await loadedCard({ orientation: 'horizontal', mode: 'daily' });
    daily.grid = [{ date: 'w', vals: [1, 2, 3, 4, 5, 6, 7] }];
    assert.deepEqual(plain(daily.row_title_labels(true)), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
});

/* --- corner cell ---------------------------------------------------------------------- */

test('the corner cell is 50px until measured, then the measured width', async () => {
    const card = await loadedCard({ orientation: 'horizontal' });
    let text = markup(card.render());
    assert.match(text, /<th class="hm-row-title" style="width: 50px; min-width: 50px;">/);
    card.row_title_px = 15;
    text = markup(card.render());
    assert.match(text, /<th class="hm-row-title" style="width: 15px; min-width: 15px;">/);
    // Measured as nothing (no labels yet, or a hidden card): back to the default.
    card.row_title_px = 0;
    assert.equal(card.row_title_width_px(), 50);
});

test('horizontal hides the corner label visually; vertical shows it', async () => {
    const horizontal = await loadedCard({ orientation: 'horizontal' });
    assert.match(markup(horizontal.render()), /<span class="visually-hidden">Time<\/span>/);
    const vertical = await loadedCard();
    assert.match(markup(vertical.render()), /<th class="hm-row-title"[^>]*>\s*<span class="">Date<\/span>/);
});

/* --- gutter --------------------------------------------------------------------------- */

test('the gutter is 52px until measured and reaches the CSS as --hm-gutter', async () => {
    const card = await loadedCard({ display: { compact: true } });
    assert.equal(card.gutter_px(), 52);
    assert.match(markup(card.render()), /<div class="card-content" style="--hm-gutter: 52px;">/);
    card.measured_gutter_px = 21;
    assert.match(markup(card.render()), /<div class="card-content" style="--hm-gutter: 21px;">/);
});

test('cell widths, date header thinning and the flat legend use the measured gutter', async () => {
    const card = await loadedCard({ orientation: 'horizontal', display: { compact: true } });
    card.grid_width = 112;
    card.grid_height = 200;
    card.grid = Array.from({ length: 20 }, (_, i) => day(`d${i}`));
    card.meta.scale.unit = 'W';
    const measure = (gutter) => {
        card.measured_gutter_px = gutter;
        return {
            stride: card.column_label_stride(),
            captions: count(markup(card.render_legend()), /class="legend-caption/g),
            usable: card.grid_width - card.gutter_px()
        };
    };
    // 60px of columns and legend bar at the old 52px; 91px at a measured 21px.
    const old = measure(52);
    const fitted = measure(21);
    assert.equal(old.usable, 60);
    assert.equal(fitted.usable, 91);
    assert.ok(fitted.stride < old.stride, `stride ${fitted.stride} < ${old.stride}`);
    assert.ok(fitted.captions > old.captions, `captions ${fitted.captions} > ${old.captions}`);
});

test('the flat legend and the small title take their margin from --hm-gutter', () => {
    const css = HeatmapCard.styles.strings.join('');
    assert.match(css, /\.legend-flat \{\s*margin: 8px 0 0 var\(--hm-gutter, 52px\);/);
    assert.match(css, /margin: 8px 0 0 clamp\(0px, calc\(100% - var\(--hm-gutter, 52px\) - 6em\), var\(--hm-gutter, 52px\)\);/);
    assert.doesNotMatch(css, /\.hm-row-title \{[^}]*width: 50px/, 'no fixed column width left in CSS');
});

/* --- fixed height --------------------------------------------------------------------- */

test('fixed-height horizontal labels sit against the cells, not the left edge', () => {
    const css = HeatmapCard.styles.strings.join('');
    assert.match(css, /table\.horizontal\.fixed-height td\.hm-row-title > span \{\s*left: auto;\s*right: 6px;/);
    // Only body labels are lifted out of the flow: the corner label is not.
    assert.match(css, /table\.fixed-height td\.hm-row-title > span \{\s*position: absolute;/);
    assert.doesNotMatch(css, /table\.fixed-height \.hm-row-title > span/);
});

/* --- measurement ---------------------------------------------------------------------- */

test('the sizer width is rounded up, and the gutter is the corner cell right edge', () => {
    const card = new HeatmapCard();
    card.record_row_title_width(14.2);
    assert.equal(card.row_title_px, 15);
    const grid = { getBoundingClientRect: () => ({ left: 16 }) };
    const corner = { getBoundingClientRect: () => ({ right: 37.5 }) };
    card.record_gutter(grid, corner);
    assert.equal(card.measured_gutter_px, 21.5);
    // Sub-pixel jitter is ignored, or re-rendering could loop.
    const again = { getBoundingClientRect: () => ({ right: 37.8 }) };
    card.record_gutter(grid, again);
    assert.equal(card.measured_gutter_px, 21.5);
});

test('the observer watches the sizer and the corner cell, and records both', () => {
    const observers = [];
    vm_global.ResizeObserver = class {
        constructor(fn) { this.callback = fn; this.observed = []; observers.push(this); }
        observe(el) { this.observed.push(el); }
        disconnect() {}
    };
    try {
        const card = new HeatmapCard();
        card.setConfig({ entity: 'sensor.a' });
        const corner = { getBoundingClientRect: () => ({ right: 40 }) };
        const sizer = { parentElement: corner };
        const grid = {
            tHead: null,
            getBoundingClientRect: () => ({ left: 10 })
        };
        const root = {
            querySelector: (selector) => ({ '#grid': grid, '.hm-row-sizer': sizer })[selector] ?? null
        };
        Object.defineProperty(card, 'renderRoot', { value: root, configurable: true });
        card.observe_grid();
        assert.equal(observers.length, 1);
        assert.ok(observers[0].observed.includes(sizer));
        assert.ok(observers[0].observed.includes(corner));

        observers[0].callback([{ target: sizer, contentRect: { width: 16.4, height: 0 } }]);
        assert.equal(card.row_title_px, 17);
        assert.equal(card.measured_gutter_px, 30);

        // A new sizer (Lit replaced the table): watch the new one.
        root.querySelector = (selector) => ({ '#grid': grid, '.hm-row-sizer': { parentElement: corner } })[selector] ?? null;
        card.observe_grid();
        assert.equal(observers.length, 2);
    } finally {
        delete vm_global.ResizeObserver;
    }
});

/* --- ticks ---------------------------------------------------------------------------- */

test('labelled time-axis rows get a tick; rows between labels are blank, not dotted', async () => {
    const card = await loadedCard({ orientation: 'horizontal', display: { time_labels: 3 } });
    card.grid = [day('a')];
    const text = markup(card.render());
    const rows = Array.from(text.matchAll(/<td class="hm-row-title"><span class="([^"]*)">([^<]*)<\/span>/g),
        (m) => [m[1], m[2]]);
    assert.equal(rows.length, 24);
    assert.deepEqual(rows.slice(0, 4), [['hm-tick', '00'], ['', ''], ['', ''], ['hm-tick', '03']]);
    assert.doesNotMatch(text, /·<\/span>/);
});

test('the tick sits in the column padding, against the cells, in both height modes', () => {
    const css = HeatmapCard.styles.strings.join('');
    assert.match(css, /table\.horizontal \.hm-row-title \{\s*text-align: right;\s*padding-right: 6px;/);
    assert.match(css, /span\.hm-tick::after \{[^}]*right: -6px;[^}]*width: 4px;[^}]*border-top: 1px solid currentcolor;/);
    assert.match(css, /table\.horizontal\.fixed-height td\.hm-row-title > span \{\s*left: auto;\s*right: 6px;/);
});
