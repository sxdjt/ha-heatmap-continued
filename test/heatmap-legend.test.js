'use strict';

/*
    Legend position and compact legend (#22): config, thin_ticks(), the three legend
    layouts, the grid header measurement the side legend needs, and the editor's
    Legend select and Compact legend switch.
*/

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCard } = require('./helpers/load-card.js');
const { fakeHass, hourlyRows, settle, markup, handlers } = require('./helpers/fixtures.js');
const { fakeRoot } = require('./helpers/fake-dom.js');

const { HeatmapCard, HeatmapCardEditor, thin_ticks, LEGEND_LABEL_GAP_PX, vm_global } = loadCard();

const plain = (value) => JSON.parse(JSON.stringify(value));
const ATTRS = { state_class: 'measurement', friendly_name: 'Sensor A', unit_of_measurement: 'W' };
// legend_scale()'s ticks for a relative scale: every 20%.
const SIX = [[0, 0], [20, 10], [40, 20], [60, 30], [80, 40], [100, 50]];
const positions = (ticks) => Array.from(ticks, (tick) => tick[0]);
const count = (text, pattern) => (text.match(pattern) ?? []).length;

// A connected card whose first fetch has been answered; data range 0-50.
async function loadedCard(display = {}) {
    const hass = fakeHass({ 'sensor.a': { state: '1', attributes: ATTRS } });
    const card = new HeatmapCard();
    card.setConfig({ entity: 'sensor.a', display });
    card.hass = hass;
    card.connectedCallback();
    hass.requests[0].resolve({ 'sensor.a': hourlyRows((i) => i * 10, 6) });
    await settle();
    card.meta.data = { min: 0, max: 50 };
    return card;
}

/* --- config ------------------------------------------------------------------------ */

test('display.legend takes true, false, bottom or right', () => {
    const card = new HeatmapCard();
    for (const legend of [true, false, 'bottom', 'right']) {
        assert.doesNotThrow(() => card.setConfig({ entity: 'sensor.a', display: { legend } }), String(legend));
    }
    for (const legend of ['left', 'Right', 'top', 1, null]) {
        assert.throws(() => card.setConfig({ entity: 'sensor.a', display: { legend } }),
            /`display.legend` must be true, false, bottom or right/, String(legend));
    }
});

test('display.compact must be a boolean', () => {
    const card = new HeatmapCard();
    for (const compact of [true, false]) {
        assert.doesNotThrow(() => card.setConfig({ entity: 'sensor.a', display: { compact } }));
    }
    // Still meaningful with the legend hidden: it compacts the navigation row.
    assert.doesNotThrow(() => card.setConfig({ entity: 'sensor.a', display: { legend: false, compact: true } }));
    for (const compact of ['yes', 1, null]) {
        assert.throws(() => card.setConfig({ entity: 'sensor.a', display: { compact } }),
            /`display.compact` must be a boolean/, String(compact));
    }
});

test('the beta key display.legend_compact names its replacement', () => {
    const card = new HeatmapCard();
    for (const legend_compact of [true, false]) {
        assert.throws(() => card.setConfig({ entity: 'sensor.a', display: { legend_compact } }),
            /`display.legend_compact` is now `display.compact`/, String(legend_compact));
    }
});

test('legend_position and is_compact read the config', () => {
    const card = new HeatmapCard();
    const cases = [[undefined, 'bottom'], [true, 'bottom'], ['bottom', 'bottom'], ['right', 'right'], [false, null]];
    for (const [legend, expected] of cases) {
        card.setConfig({ entity: 'sensor.a', display: legend === undefined ? {} : { legend } });
        assert.equal(card.legend_position(), expected, String(legend));
        assert.equal(card.is_compact(), false);
    }
    card.setConfig({ entity: 'sensor.a', display: { compact: true } });
    assert.equal(card.is_compact(), true);
    card.setConfig({ entity: 'sensor.a' });
    assert.equal(card.legend_position(), 'bottom', 'no display object at all');
});

/* --- thin_ticks ---------------------------------------------------------------------- */

test('thin_ticks keeps every tick until the legend is measured, and short lists whole', () => {
    const all = thin_ticks(SIX, 0, () => 1000);
    assert.deepEqual(positions(all), positions(SIX));
    assert.notEqual(all, SIX, 'a copy, not the caller array');
    assert.deepEqual(positions(thin_ticks(SIX, NaN, () => 10)), positions(SIX));
    const two = [[0, 0], [100, 9]];
    assert.deepEqual(positions(thin_ticks(two, 10, () => 50)), [0, 100], 'both ends, even when they collide');
    assert.deepEqual(positions(thin_ticks([[50, 1]], 100, () => 10)), [50]);
    assert.deepEqual(positions(thin_ticks([], 100, () => 10)), []);
});

test('thin_ticks drops captions that would overlap, keeping both ends', () => {
    assert.equal(LEGEND_LABEL_GAP_PX, 6);
    // 10px captions want 16px between centres. The end captions are inset, so their
    // centres are 5px in from each end: 5, 20, 40, 60, 80, 95.
    assert.deepEqual(positions(thin_ticks(SIX, 100, () => 10)), [0, 40, 60, 100]);
    // Plenty of room: nothing dropped.
    assert.deepEqual(positions(thin_ticks(SIX, 1000, () => 10)), positions(SIX));
    // No room for any middle caption.
    assert.deepEqual(positions(thin_ticks(SIX, 30, () => 10)), [0, 100]);
    // Widths per caption: a wide middle caption is dropped, a narrow one kept.
    const wide = (tick) => (tick[1] === 20 ? 60 : 10);
    assert.deepEqual(positions(thin_ticks(SIX, 100, wide)), [0, 60, 100]);
});

test('thin_ticks spaces uneven absolute steps by position', () => {
    const steps = [[0, 0], [2, 1], [50, 25], [97, 48], [100, 50]];
    assert.deepEqual(positions(thin_ticks(steps, 200, () => 20)), [0, 50, 100]);
});

/* --- captions ------------------------------------------------------------------------ */

test('legend_tick_text applies decimals and the scale unit', () => {
    const text = (display, unit, value) => HeatmapCard.prototype.legend_tick_text.call(
        { config: { display }, meta: { scale: { unit } } }, value);
    assert.equal(text({}, 'W', 5), '5 W');
    assert.equal(text({ decimals: 2 }, 'W', 5), '5.00 W');
    assert.equal(text({}, undefined, 12.5), '12.5', 'no unit, no trailing space');
    assert.equal(text({ decimals: 0 }, '', 12.5), '13');
});

test('legend_end_class marks the end captions', () => {
    const end = HeatmapCard.prototype.legend_end_class;
    assert.deepEqual([0, 1, 2].map((i) => end(i, 3)), ['first', '', 'last']);
    assert.equal(end(0, 1), 'first', 'a lone tick counts as the first');
});

/* --- render: bottom ------------------------------------------------------------------- */

test('true, bottom and unset all draw the original legend below the grid', async () => {
    const card = await loadedCard();
    const unset = markup(card.render());
    assert.match(unset, /<\/table>[\s\S]*class="legend-container"/);
    assert.doesNotMatch(unset, /hm-with-side-legend|hm-grid-wrap|legend-flat|legend-side/);
    for (const legend of [true, 'bottom']) {
        card.config.display = { legend };
        assert.equal(markup(card.render()), unset, String(legend));
    }
});

test('the original legend keeps its rotated captions and shadows', async () => {
    const card = await loadedCard({ decimals: 1 });
    const text = markup(card.render_legend());
    assert.equal(count(text, /class="legend-tick"/g), 6);
    assert.equal(count(text, /class="legend-shadow"/g), 6);
    assert.match(text, /<div class="caption">20\.0<\/div>/);
});

test('display.legend false draws no legend in either position', async () => {
    const card = await loadedCard({ legend: false, compact: true });
    assert.equal(card.render_legend(), undefined);
    assert.doesNotMatch(markup(card.render()), /legend-|hm-with-side-legend/);
});

test('compact also compacts the navigation row, with or without a legend', async () => {
    assert.match(markup((await loadedCard()).render_navigation()), /<div class="nav-controls">/);
    for (const display of [{ compact: true }, { legend: false, compact: true }]) {
        const card = await loadedCard(display);
        assert.match(markup(card.render_navigation()), /<div class="nav-controls compact">/, JSON.stringify(display));
    }
});

test('navigation buttons are filled, 24px tall, and 18px when compact', () => {
    const css = HeatmapCard.styles.strings.join('');
    // The body of the rule whose whole selector list is `selector` (not one of a group).
    const rule = (selector) => {
        const head = `${selector} {`;
        for (let at = css.indexOf(head); at >= 0; at = css.indexOf(head, at + 1)) {
            const before = css.slice(0, at);
            if (/\n[ \t]*$/.test(before) && !/,\s*$/.test(before)) { return css.slice(at, css.indexOf('}', at)); }
        }
        assert.fail(`no rule for ${selector}`);
    };
    const button = rule('.nav-btn');
    assert.match(button, /background: var\(--secondary-background-color\)/);
    assert.match(button, /color: var\(--primary-text-color\)/);
    assert.match(button, /min-width: 24px/);
    assert.match(button, /height: 24px/);
    // Compact: 18px tall with the range text left at its normal size (#23 feedback:
    // text height exactly looked squashed on ha-test).
    const compact = rule('.nav-controls.compact .nav-btn');
    assert.match(compact, /height: 18px/);
    assert.match(compact, /border: 0/);
    assert.doesNotMatch(css, /\.nav-controls\.compact \.nav-range/);
});

test('the compact bottom legend is flat, under the cells, and thinned to the grid width', async () => {
    const card = await loadedCard({ compact: true });
    card.meta.scale.unit = 'W';
    const full = markup(card.render());
    assert.match(full, /<\/table>[\s\S]*class="legend-flat"/);
    assert.doesNotMatch(full, /legend-container|legend-side|hm-with-side-legend/);
    let text = markup(card.render_legend());
    assert.match(text, /linear-gradient\(90deg, /);
    assert.equal(count(text, /class="legend-mark"/g), 6, 'unmeasured: every tick');
    assert.equal(count(text, /class="legend-caption/g), 6);

    // 100px of bar (the grid less the unmeasured 52px row-title gutter). "0 W" is 18px, "10 W" 24px.
    card.grid_width = 152;
    text = markup(card.render_legend());
    const captions = Array.from(text.matchAll(/class="legend-caption ([a-z]*)"\s*style="left: ([\d.]+)%;">([^<]*)</g),
        (m) => [m[1], Number(m[2]), m[3]]);
    assert.deepEqual(captions, [['first', 0, '0 W'], ['', 40, '20 W'], ['last', 100, '50 W']]);
    assert.equal(count(text, /class="legend-mark"/g), 3, 'a dropped caption takes its mark with it');
});

/* --- render: right -------------------------------------------------------------------- */

test('the right legend sits in a row beside the grid, with the status below', async () => {
    const card = await loadedCard({ legend: 'right' });
    const text = markup(card.render());
    assert.match(text, /<div class="hm-with-side-legend">\s*<div class="hm-grid-wrap">\s*<table id="grid"/);
    assert.match(text, /<\/table><\/div>\s*<div class="legend-side" style="padding-top: 0px;">/);
    assert.equal(count(text, /class="legend-side/g), 1, 'one legend, not a second one below');
    assert.doesNotMatch(text, /legend-container|legend-flat/);
    assert.match(text, /<div id="tooltip"/);
});

test('the right legend runs high at the top, below the header row', async () => {
    const card = await loadedCard({ legend: 'right' });
    let text = markup(card.render_legend());
    assert.match(text, /linear-gradient\(0deg, /);
    assert.equal(count(text, /class="legend-caption/g), 6, 'unmeasured: every tick');
    assert.equal(count(text, /class="legend-sizer"/g), 6);
    assert.match(text, /class="legend-caption first"\s*style="bottom: 0%;">0</);
    assert.match(text, /class="legend-caption last"\s*style="bottom: 100%;">50</);

    // 60px of bar beside the cells: 14px lines leave room for the two ends only.
    card.grid_height = 80;
    card.grid_header_height = 20;
    text = markup(card.render_legend());
    assert.match(text, /style="padding-top: 20px;"/);
    assert.deepEqual(Array.from(text.matchAll(/style="bottom: ([\d.]+)%;">[^<]/g), (m) => Number(m[1])), [0, 100]);
    assert.equal(count(text, /class="legend-sizer"/g), 6, 'the column keeps its width');
});

test('the compact right legend is narrower and fits more captions', async () => {
    const card = await loadedCard({ legend: 'right', compact: true });
    card.grid_height = 80;
    card.grid_header_height = 20;
    const text = markup(card.render_legend());
    assert.match(text, /<div class="legend-side compact"/);
    // 12px lines in the same 60px: the 40% caption fits now.
    assert.deepEqual(Array.from(text.matchAll(/style="bottom: ([\d.]+)%;">[^<]/g), (m) => Number(m[1])), [0, 40, 100]);
});

test('the right legend works in horizontal layout and with a fixed height', async () => {
    const card = await loadedCard({ legend: 'right', height: 200 });
    card.config.orientation = 'horizontal';
    const text = markup(card.render());
    assert.match(text, /<div class="hm-grid-wrap">\s*<table id="grid" class="[^"]*horizontal/);
    assert.match(text, /class="legend-side"/);
});

/* --- grid header measurement ------------------------------------------------------------ */

test('the ResizeObserver also records the header row height', async () => {
    let callback;
    vm_global.ResizeObserver = class {
        constructor(fn) { callback = fn; }
        observe() {}
        disconnect() {}
    };
    try {
        const card = await loadedCard({ legend: 'right' });
        const root = fakeRoot([1]);
        Object.defineProperty(card, 'renderRoot', { value: root, configurable: true });
        let header = 18;
        root.grid.tHead = { getBoundingClientRect: () => ({ height: header }) };
        card.firstUpdated();
        callback([{ target: root.grid, contentRect: { width: 300, height: 120 } }]);
        assert.deepEqual([card.grid_width, card.grid_height, card.grid_header_height], [300, 120, 18]);
        header = 30;
        callback([{ target: root.grid, contentRect: { width: 300, height: 120 } }]);
        assert.equal(card.grid_header_height, 30, 'a header change alone is picked up');
        header = 30.4;
        callback([{ target: root.grid, contentRect: { width: 300, height: 120 } }]);
        assert.equal(card.grid_header_height, 30, 'sub-pixel changes are ignored');
        delete root.grid.tHead;
        callback([{ target: root.grid, contentRect: { width: 300, height: 120 } }]);
        assert.equal(card.grid_header_height, 0, 'no header row');
    } finally {
        delete vm_global.ResizeObserver;
    }
});

/* --- editor ---------------------------------------------------------------------------- */

const STATES = { 'sensor.m': { state: '1', attributes: { state_class: 'measurement', unit_of_measurement: 'W' } } };

async function editorFor(display) {
    vm_global.loadCardHelpers = () => Promise.resolve({
        createCardElement: () => Promise.resolve({ constructor: { getConfigElement: () => Promise.resolve() } })
    });
    if (!vm_global.customElements.get('ha-entity-picker')) {
        vm_global.customElements.define('ha-entity-picker', class {});
    }
    const editor = new HeatmapCardEditor();
    editor.hass = {
        states: STATES, config: { unit_system: { temperature: '°C' } }, language: 'en',
        // The range hint fetches the sensor's statistics; none here.
        callWS: () => Promise.resolve({})
    };
    await editor.setConfig(display === undefined ? { entity: 'sensor.m' } : { entity: 'sensor.m', display });
    editor.root = editor.createRenderRoot();
    return editor;
}

function choose(editor, value) {
    const [listener] = editor.root.listeners['value-changed'];
    listener({ stopPropagation() {}, target: { configValue: 'display.legend' }, detail: { value } });
    return plain(editor.dispatched_events.at(-1).detail.config);
}

test('the Legend select shows the configured position', async () => {
    const cases = [[undefined, 'bottom'], [true, 'bottom'], ['bottom', 'bottom'], ['right', 'right'], [false, 'hidden']];
    for (const [legend, expected] of cases) {
        const editor = await editorFor(legend === undefined ? undefined : { legend });
        assert.equal(editor._legend_choice(), expected, String(legend));
        const text = markup(editor.render());
        assert.match(text, /\.label=Legend\s*\.selector=\[object Object\]\s*\.value=(\w+)/);
        assert.equal(/\.label=Legend\s*\.selector=\[object Object\]\s*\.value=(\w+)/.exec(text)[1], expected);
    }
});

test('the Legend select stores hidden as false, right as right, and drops the default', async () => {
    const editor = await editorFor({ legend: true, labels: true });
    assert.deepEqual(choose(editor, 'hidden').display, { legend: false, labels: true });
    assert.deepEqual(choose(editor, 'right').display, { legend: 'right', labels: true });
    assert.deepEqual(choose(editor, 'bottom').display, { labels: true });

    const bare = await editorFor({ legend: 'right' });
    assert.equal(choose(bare, 'bottom').display, undefined, 'an emptied display is removed');
    assert.equal(choose(bare, undefined).display, undefined, 'a cleared select means the default');
    const none = await editorFor();
    assert.deepEqual(choose(none, 'right').display, { legend: 'right' }, 'display is created when needed');
    assert.equal(none.dispatched_events.length, 1, 'one config-changed per choice');
});

test('the Compact switch is named, hidden only with legend and navigation both off, and writes its key', async () => {
    const name = 'Compact legend and navigation';
    const neither = await editorFor({ legend: false, navigation: false });
    assert.doesNotMatch(markup(neither.render()), /Compact legend/);
    // Either part on is enough: the switch compacts the navigation row too.
    assert.match(markup((await editorFor({ legend: false })).render()), /<label>Compact legend and navigation<\/label>/);
    assert.match(markup((await editorFor({ navigation: false })).render()), /<label>Compact legend and navigation<\/label>/);

    const editor = await editorFor({ legend: 'right' });
    const text = markup(editor.render());
    assert.match(text, new RegExp(`<label>${name}</label>\\s*<ha-switch\\s*aria-label="${name}"`));
    assert.match(text, new RegExp(`<span class="visually-hidden">${name}</span></ha-switch>`));
    const [toggle] = handlers(editor.render()).filter((fn) => /compact = e\.target\.checked/.test(String(fn)));
    toggle({ target: { checked: true } });
    assert.deepEqual(plain(editor.dispatched_events.at(-1).detail.config.display), { legend: 'right', compact: true });

    const checked = await editorFor({ compact: true });
    assert.match(markup(checked.render()), new RegExp(`aria-label="${name}"\\s*\\.checked=true`));
});
