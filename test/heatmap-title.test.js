'use strict';

/*
    Small title below the grid (display.title: below, #23): config, where it renders in
    each legend layout and before data, and the editor's Title position select.
*/

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCard } = require('./helpers/load-card.js');
const { fakeHass, hourlyRows, settle, markup } = require('./helpers/fixtures.js');

const { HeatmapCard, HeatmapCardEditor, vm_global } = loadCard();

const plain = (value) => JSON.parse(JSON.stringify(value));
const ATTRS = { state_class: 'measurement', friendly_name: 'Sensor A', unit_of_measurement: 'W' };
const TITLE = /<div class="hm-title-below" role="heading" aria-level="2">([^<]*)<\/div>/;

async function loadedCard(config = {}) {
    const hass = fakeHass({ 'sensor.a': { state: '1', attributes: ATTRS } });
    const card = new HeatmapCard();
    card.setConfig({ entity: 'sensor.a', ...config });
    card.hass = hass;
    card.connectedCallback();
    hass.requests[0].resolve({ 'sensor.a': hourlyRows((i) => i * 10, 6) });
    await settle();
    return card;
}

/* --- config ------------------------------------------------------------------------ */

test('display.title takes header or below', () => {
    const card = new HeatmapCard();
    for (const title of ['header', 'below']) {
        assert.doesNotThrow(() => card.setConfig({ entity: 'sensor.a', display: { title } }), title);
    }
    for (const title of ['Below', 'footer', 'My title', true, null]) {
        assert.throws(() => card.setConfig({ entity: 'sensor.a', display: { title } }),
            /`display.title` must be header or below \(the title text itself is the top-level `title`\)/,
            String(title));
    }
});

test('title_position defaults to header', () => {
    const card = new HeatmapCard();
    card.setConfig({ entity: 'sensor.a' });
    assert.equal(card.title_position(), 'header');
    card.setConfig({ entity: 'sensor.a', display: { title: 'header' } });
    assert.equal(card.title_position(), 'header');
    card.setConfig({ entity: 'sensor.a', display: { title: 'below' } });
    assert.equal(card.title_position(), 'below');
    assert.equal(Object.create(HeatmapCard.prototype).title_position(), 'header', 'no config yet');
});

/* --- render ------------------------------------------------------------------------ */

test('header keeps the ha-card header and draws no small title', async () => {
    const card = await loadedCard();
    const text = markup(card.render());
    assert.match(text, /<ha-card header="Sensor A"/);
    assert.doesNotMatch(text, /hm-title-below/);
});

test('below moves the friendly name under the bottom legend, as a heading', async () => {
    const card = await loadedCard({ display: { title: 'below' } });
    const text = markup(card.render());
    assert.match(text, /<ha-card header=""/);
    assert.equal(TITLE.exec(text)[1], 'Sensor A');
    assert.match(text, /class="legend-container"[\s\S]*class="hm-title-below"/, 'at the bottom, after the legend');
    assert.doesNotMatch(text, /hm-with-side-legend/);
});

test('below shows a configured title, and title: null hides it in either position', async () => {
    const titled = await loadedCard({ title: 'Garden', display: { title: 'below' } });
    assert.equal(TITLE.exec(markup(titled.render()))[1], 'Garden');
    const hidden = await loadedCard({ title: null, display: { title: 'below' } });
    const text = markup(hidden.render());
    assert.match(text, /<ha-card header=""/);
    assert.doesNotMatch(text, /hm-title-below/);
});

test('with the legend on the right, the title sits in the grid column below the status', async () => {
    const card = await loadedCard({ display: { title: 'below', legend: 'right', legend_compact: true } });
    card.grid_status = 'Nothing yet';
    const text = markup(card.render());
    assert.match(text,
        /<div class="hm-with-side-legend">[\s\S]*class="legend-side compact"[\s\S]*<h3>Nothing yet<\/h3>\s*<div class="hm-title-below"[^>]*>Sensor A<\/div>\s*<\/div>/);
});

test('the bottom layout keeps grid, status, legend and title in that order', async () => {
    const card = await loadedCard({ display: { title: 'below', legend_compact: true } });
    card.grid_status = 'Nothing yet';
    const text = markup(card.render());
    const at = (pattern) => text.search(pattern);
    const order = [/<\/table>/, /<h3>Nothing yet/, /class="legend-flat"/, /class="hm-title-below"/].map(at);
    assert.ok(order.every((pos) => pos >= 0), String(order));
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('before data arrives, below shows the configured title under the status', () => {
    const card = new HeatmapCard();
    card.setConfig({ entity: 'sensor.a', title: 'Garden', display: { title: 'below' } });
    card.grid_status = 'Loading';
    let text = markup(card.render());
    assert.match(text, /<ha-card header=""/);
    assert.match(text, /<h3>Loading<\/h3>\s*<div class="hm-title-below"[^>]*>Garden</);

    card.setConfig({ entity: 'sensor.a', display: { title: 'below' } });
    text = markup(card.render());
    assert.doesNotMatch(text, /hm-title-below/, 'no friendly name before hass');

    card.setConfig({ entity: 'sensor.a', title: 'Garden' });
    assert.match(markup(card.render()), /<ha-card header="Garden"/);
});

test('render_title_below draws nothing for no text', () => {
    const card = Object.create(HeatmapCard.prototype);
    assert.equal(card.render_title_below(''), '');
    assert.equal(card.render_title_below(undefined), '');
    assert.equal(TITLE.exec(markup(card.render_title_below('Kitchen')))[1], 'Kitchen');
});

/* --- editor ---------------------------------------------------------------------------- */

const STATES = { 'sensor.m': { state: '1', attributes: { state_class: 'measurement', unit_of_measurement: 'W' } } };
const POSITION = /\.label=Title position\s*\.selector=\[object Object\]\s*\.value=(\w+)/;

async function editorFor(config) {
    vm_global.loadCardHelpers = () => Promise.resolve({
        createCardElement: () => Promise.resolve({ constructor: { getConfigElement: () => Promise.resolve() } })
    });
    if (!vm_global.customElements.get('ha-entity-picker')) {
        vm_global.customElements.define('ha-entity-picker', class {});
    }
    const editor = new HeatmapCardEditor();
    editor.hass = {
        states: STATES, config: { unit_system: { temperature: '°C' } }, language: 'en',
        callWS: () => Promise.resolve({})
    };
    await editor.setConfig({ entity: 'sensor.m', ...config });
    editor.root = editor.createRenderRoot();
    return editor;
}

function choose(editor, value) {
    const [listener] = editor.root.listeners['value-changed'];
    listener({ stopPropagation() {}, target: { configValue: 'display.title' }, detail: { value } });
    return plain(editor.dispatched_events.at(-1).detail.config);
}

test('the Title position select shows the configured position, only while the title is on', async () => {
    assert.equal(POSITION.exec(markup((await editorFor({})).render()))[1], 'header');
    assert.equal(POSITION.exec(markup((await editorFor({ display: { title: 'header' } })).render()))[1], 'header');
    assert.equal(POSITION.exec(markup((await editorFor({ display: { title: 'below' } })).render()))[1], 'below');
    const off = markup((await editorFor({ title: null, display: { title: 'below' } })).render());
    assert.doesNotMatch(off, /Title position/);
});

test('the Title position select stores below and drops the default', async () => {
    const editor = await editorFor({ display: { legend: 'right' } });
    assert.deepEqual(choose(editor, 'below').display, { legend: 'right', title: 'below' });
    const set = await editorFor({ display: { title: 'below', legend: 'right' } });
    assert.deepEqual(choose(set, 'header').display, { legend: 'right' });
    const only = await editorFor({ display: { title: 'below' } });
    assert.equal(choose(only, 'header').display, undefined, 'an emptied display is removed');
    assert.equal(choose(only, undefined).display, undefined, 'a cleared select means the default');
    const none = await editorFor({});
    assert.deepEqual(choose(none, 'below').display, { title: 'below' });
});
