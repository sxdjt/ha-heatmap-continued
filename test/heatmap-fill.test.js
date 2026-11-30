'use strict';

/*
    Card height (#23): fill mode, where a card given a number of rows in the sections
    view's Layout tab fills that height exactly, and display.height drawing the grid at
    exactly the height asked for.
*/

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCard } = require('./helpers/load-card.js');
const { markup } = require('./helpers/fixtures.js');

const {
    HeatmapCard, HeatmapCardEditor, vm_global, fixed_section_rows, MIN_CELL_PX, FILL_TOLERANCE_PX
} = loadCard();

const DAYS = 7;

// A configured card with `DAYS` vertical rows of data, laid out by HA as `layout`.
function sizedCard(config = {}, layout = 'grid') {
    const card = new HeatmapCard();
    card.setConfig({ entity: 'sensor.a', ...config });
    card.layout = layout;
    card.grid = new Array(DAYS).fill(null).map(() => ({ vals: new Array(24).fill(1) }));
    return card;
}

const FILL = { grid_options: { columns: 12, rows: 3 } };

/*
    Elements for update_fill(): a card whose inner box runs from 1 to 183 (a 184px slot
    with a 1px border), content ending at `content_bottom`, a tbody `body_height` tall.
*/
function layoutBoxes(body_height, content_bottom) {
    const grid = { tBodies: [{ getBoundingClientRect: () => ({ height: body_height }) }] };
    const card = { clientTop: 1, clientHeight: 182, getBoundingClientRect: () => ({ top: 0 }) };
    const content = { getBoundingClientRect: () => ({ bottom: content_bottom }) };
    return [grid, card, content];
}

/* --- rows from the Layout tab --------------------------------------------------------- */

test('fixed_section_rows reads the rows the user set in the Layout tab', () => {
    assert.equal(fixed_section_rows({ grid_options: { rows: 3 } }), 3);
    assert.equal(fixed_section_rows({ grid_options: { rows: 2.5 } }), 2.5);
    // Written by HA before 2024.11, and still honoured by it.
    assert.equal(fixed_section_rows({ layout_options: { grid_rows: 4 } }), 4);
    assert.equal(fixed_section_rows({ grid_options: { rows: 3 }, layout_options: { grid_rows: 4 } }), 3);
    for (const config of [
        {}, undefined, { grid_options: {} }, { grid_options: { rows: 'auto' } },
        { grid_options: { rows: 0 } }, { grid_options: { rows: -2 } },
        { grid_options: { rows: '3' } }, { grid_options: { rows: NaN } }, { grid_options: null }
    ]) {
        assert.equal(fixed_section_rows(config), undefined, JSON.stringify(config));
    }
});

test('setConfig keeps the Layout tab rows', () => {
    assert.equal(sizedCard(FILL).config.section_rows, 3);
    assert.equal(sizedCard({}).config.section_rows, undefined);
});

test('fill mode needs both set rows and a sections view', () => {
    assert.equal(sizedCard(FILL).fills_section(), true);
    assert.equal(sizedCard(FILL, null).fills_section(), false, 'masonry: HA ignores grid_options');
    assert.equal(sizedCard(FILL, 'panel').fills_section(), false);
    assert.equal(sizedCard({}).fills_section(), false, 'automatic height, as since #19');
    assert.equal(sizedCard({ grid_options: { rows: 'auto' } }).fills_section(), false);
});

test('the fill host attribute follows fill mode on every update', () => {
    const card = sizedCard(FILL);
    card.willUpdate(new Map());
    assert.ok(card.host_attributes.has('fill'));
    card.layout = undefined;
    card.willUpdate(new Map());
    assert.ok(!card.host_attributes.has('fill'));
});

test('willUpdate() calls through to the base class when it has one', () => {
    const card = sizedCard(FILL);
    const base = Object.getPrototypeOf(HeatmapCard.prototype);
    const seen = [];
    base.willUpdate = (changed) => seen.push(changed);
    try {
        card.willUpdate('changed');
    } finally {
        delete base.willUpdate;
    }
    assert.deepEqual(seen, ['changed']);
    assert.ok(card.host_attributes.has('fill'));
});

test('getGridOptions still asks for automatic height', () => {
    assert.equal(sizedCard(FILL).getGridOptions().rows, 'auto');
});

test('fill mode CSS stretches the card to its slot without clipping it', () => {
    const css = HeatmapCard.styles.strings.join('');
    assert.match(css, /:host\(\[fill\]\) \{\s*display: block;\s*height: 100%;\s*\}/);
    assert.match(css, /:host\(\[fill\]\) ha-card \{\s*height: 100%;\s*box-sizing: border-box;\s*\}/);
    // Clipping would cut off tooltips near the card's edges.
    assert.doesNotMatch(css, /:host\(\[fill\]\)[^}]*overflow/);
});

/* --- grid height ------------------------------------------------------------------------ */

test('in fill mode the measured height wins over display.height, once measured', () => {
    const card = sizedCard({ ...FILL, display: { height: 300 } });
    assert.equal(card.grid_height_px(), 300, 'not measured yet');
    card.fill_grid_px = 83;
    assert.equal(card.grid_height_px(), 83);
    assert.equal(card.grid_css_class(), 'fixed-height');

    // Left over from fill mode, which has since been turned off: ignored.
    card.layout = undefined;
    assert.equal(card.grid_height_px(), 300);
    const auto = sizedCard({}, 'grid');
    auto.fill_grid_px = 83;
    assert.equal(auto.grid_height_px(), undefined);
});

test('grid_style does not round the row height down to whole pixels', () => {
    // 47px over 24 rows was drawn with 1px rows (24px short); 48px jumped to 2px.
    const card = sizedCard({ orientation: 'horizontal', display: { height: 47 } });
    assert.equal(card.grid_row_count(), 24);
    assert.equal(card.grid_style(), '--hm-cell-height: 1.958px;');
    card.config.display.height = 47.5;
    assert.equal(card.grid_style(), '--hm-cell-height: 1.979px;');
    // Still no row shorter than the minimum.
    card.config.display.height = 10;
    assert.equal(card.grid_style(), `--hm-cell-height: ${MIN_CELL_PX}px;`);
});

test('fixed-height body cells lose their vertical padding, header cells keep it', () => {
    const css = HeatmapCard.styles.strings.join('');
    assert.match(css, /table\.fixed-height tbody td \{\s*padding-top: 0;\s*padding-bottom: 0;\s*\}/);
    assert.doesNotMatch(css, /table\.fixed-height (thead|th)[^{]*\{[^}]*padding/);
});

/* --- label spacing in short grids -------------------------------------------------------- */

test('grid_body_height is the measured table less its header row', () => {
    const card = sizedCard({});
    assert.equal(card.grid_body_height(), 0, 'not measured yet');
    card.grid_height = 120;
    assert.equal(card.grid_body_height(), 120, 'header not measured');
    card.grid_header_height = 18;
    assert.equal(card.grid_body_height(), 102);
    card.grid_header_height = 130;
    assert.equal(card.grid_body_height(), 0);
});

test('axis labels are spaced against the rows, not the header', () => {
    // A 33px body under an 18px header: counting the header fitted in 4 labels (every
    // 7th of 24 slots, 8px apart), which overlapped.
    const horizontal = sizedCard({ orientation: 'horizontal' });
    Object.assign(horizontal, { grid_width: 400, grid_height: 51, grid_header_height: 18 });
    assert.equal(horizontal.row_label_stride(), 11);

    const vertical = sizedCard({});
    Object.assign(vertical, { grid_width: 400, grid_height: 18 + DAYS * 8, grid_header_height: 18 });
    assert.equal(vertical.row_label_stride(), 2, '8px rows need every other label for 14px');
});

test('cell labels are judged by the row height, not the header', () => {
    const card = sizedCard({});
    // 7 rows of 13px under a 30px header: 17.3px per row counting the header, which
    // passes the 14px minimum; 13px does not.
    Object.assign(card, { grid_width: 2000, grid_height: 30 + DAYS * 13, grid_header_height: 30 });
    assert.equal(card.labels_are_legible(2), false);
    card.grid_header_height = 0;
    assert.equal(card.labels_are_legible(2), true);
});

/* --- update_fill ------------------------------------------------------------------------- */

test('update_fill grows the grid into the space left at the bottom of the card', () => {
    const card = sizedCard(FILL);
    card.update_fill(...layoutBoxes(72, 172));
    assert.equal(card.fill_grid_px, 72 + 11, 'inner bottom 183 less content bottom 172');
    assert.equal(card.grid_style(), `--hm-cell-height: ${Number((83 / DAYS).toFixed(3))}px;`);
});

test('update_fill shrinks the grid when the content overflows the card', () => {
    const card = sizedCard(FILL);
    card.update_fill(...layoutBoxes(96, 196));
    assert.equal(card.fill_grid_px, 96 - 13);
});

test('update_fill stops within the tolerance, so rounding cannot keep it re-rendering', () => {
    const card = sizedCard(FILL);
    card.fill_grid_px = 83;
    card.update_fill(...layoutBoxes(83, 183 - (FILL_TOLERANCE_PX - 0.1)));
    assert.equal(card.fill_grid_px, 83);
    card.update_fill(...layoutBoxes(83, 183 - FILL_TOLERANCE_PX));
    assert.equal(card.fill_grid_px, 83 + FILL_TOLERANCE_PX);
});

test('update_fill keeps at least the minimum cell height when the slot is too short', () => {
    const card = sizedCard(FILL);
    card.update_fill(...layoutBoxes(DAYS * 14, 400));
    assert.equal(card.fill_grid_px, DAYS * MIN_CELL_PX);
    // Already at the minimum: no change, so no further re-render.
    card.update_fill(...layoutBoxes(DAYS * MIN_CELL_PX, 300));
    assert.equal(card.fill_grid_px, DAYS * MIN_CELL_PX);
});

test('update_fill does nothing outside fill mode or before there is a grid to size', () => {
    const off = sizedCard({});
    off.update_fill(...layoutBoxes(72, 172));
    assert.equal(off.fill_grid_px, undefined);

    const [grid, card, content] = layoutBoxes(72, 172);
    for (const [label, args] of [
        ['no card', [grid, null, content]],
        ['no content', [grid, card, null]],
        ['no body', [{}, card, content]]
    ]) {
        const fill = sizedCard(FILL);
        fill.update_fill(...args);
        assert.equal(fill.fill_grid_px, undefined, label);
    }
    const empty = sizedCard(FILL);
    empty.grid = [];
    empty.update_fill(grid, card, content);
    assert.equal(empty.fill_grid_px, undefined, 'no rows while loading');
});

/* --- observer --------------------------------------------------------------------------- */

test('the observer watches grid, card and content, and moves to replaced elements', () => {
    const observers = [];
    vm_global.ResizeObserver = class {
        constructor(fn) { this.callback = fn; this.observed = []; this.disconnected = false; observers.push(this); }
        observe(el) { this.observed.push(el); }
        disconnect() { this.disconnected = true; }
    };
    try {
        const card = sizedCard(FILL);
        let [grid, ha_card, content] = layoutBoxes(72, 172);
        const root = {
            querySelectorAll: () => [],
            querySelector: (selector) => ({ '#grid': grid, '#card': ha_card, '.card-content': content })[selector] ?? null
        };
        Object.defineProperty(card, 'renderRoot', { value: root, configurable: true });

        card.updated(new Map());
        assert.equal(observers.length, 1);
        assert.equal(observers[0].observed.length, 3);
        assert.ok(observers[0].observed[0] === grid && observers[0].observed[1] === ha_card &&
            observers[0].observed[2] === content);

        card.updated(new Map());
        assert.equal(observers.length, 1, 'same elements: the observer is kept');

        // The slot resized: only the card is reported, and fill mode responds.
        observers[0].callback([{ target: ha_card, contentRect: { width: 400, height: 182 } }]);
        assert.equal(card.fill_grid_px, 83);
        assert.notEqual(card.grid_width, 400, 'the grid size is only taken from the grid entry');

        // Lit replaced the table (e.g. the legend moved): watch the new one.
        grid = layoutBoxes(72, 172)[0];
        card.updated(new Map());
        assert.equal(observers.length, 2);
        assert.ok(observers[0].disconnected);
        assert.ok(observers[1].observed[0] === grid);

        // Not connected: connectedCallback() attaches it again later.
        content = layoutBoxes(72, 172)[2];
        card.isConnected = false;
        card.updated(new Map());
        assert.equal(observers.length, 2);

        card.disconnectedCallback();
        assert.equal(card._observed, undefined);
        assert.equal(card._grid_observer, undefined);
    } finally {
        delete vm_global.ResizeObserver;
    }
});

test('an element missing from the render root is not observed', () => {
    const observed = [];
    vm_global.ResizeObserver = class {
        observe(el) { observed.push(el); }
        disconnect() {}
    };
    try {
        const card = sizedCard({});
        const grid = {};
        const root = { querySelector: (selector) => (selector === '#grid' ? grid : null) };
        Object.defineProperty(card, 'renderRoot', { value: root, configurable: true });
        card.observe_grid();
        assert.equal(observed.length, 1);
        assert.ok(observed[0] === grid);
    } finally {
        delete vm_global.ResizeObserver;
    }
});

/* --- editor ------------------------------------------------------------------------------ */

const HELPER = /\.label=Grid height \(px, blank for automatic\)\s*\.helper=(.*)\n\s*\.value=/;

async function editorFor(config) {
    vm_global.loadCardHelpers = () => Promise.resolve({
        createCardElement: () => Promise.resolve({ constructor: { getConfigElement: () => Promise.resolve() } })
    });
    if (!vm_global.customElements.get('ha-entity-picker')) {
        vm_global.customElements.define('ha-entity-picker', class {});
    }
    const editor = new HeatmapCardEditor();
    editor.hass = {
        states: { 'sensor.m': { state: '1', attributes: { state_class: 'measurement', unit_of_measurement: 'W' } } },
        config: { unit_system: { temperature: '°C' } }, language: 'en',
        callWS: () => Promise.resolve({})
    };
    await editor.setConfig({ entity: 'sensor.m', ...config });
    editor.root = editor.createRenderRoot();
    return editor;
}

test('the Grid height field says it is not used while the Layout tab sets rows', async () => {
    const fill = markup((await editorFor(FILL)).render());
    assert.match(HELPER.exec(fill)[1], /^Not used while the card has a set number of rows in the Layout tab/);
    const auto = markup((await editorFor({})).render());
    assert.equal(HELPER.exec(auto)[1].trim(), '');
});
