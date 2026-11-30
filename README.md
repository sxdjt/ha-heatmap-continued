# Heatmap Card for Home Assistant - Continued

![GitHub Release](https://img.shields.io/github/v/release/sxdjt/ha-heatmap-continued?style=for-the-badge)
![GitHub License](https://img.shields.io/github/license/sxdjt/ha-heatmap-continued?style=for-the-badge)
[![AI Assisted](https://img.shields.io/badge/AI-Claude%20Code-AAAAAA.svg?style=for-the-badge)](https://claude.ai/code)

<img width="600" alt="Heatmap card showing historical data" src="images/banner.png">

A Home Assistant Lovelace card that displays sensor history as a [heat map](https://en.wikipedia.org/wiki/Heat_map), making it easy to spot patterns and trends across days at a glance.

## Continuation Notice: March 2026

In discussions on my other heatmaps cards, many people have commented that [kandsten's heatmap card](https://github.com/kandsten/ha-heatmap-card) was a good reference point.  I have checked with @kandsten and he has given his OK for me to release this as a continuation of his work.  The card will be maintained to ensure continued functionality and updated as needed.

**All credit and kudos go to @kandsten and the other contributors.**

---

## Features

- **Automatic scale selection** - picks a sensible color scale based on the entity's device class
- **Built-in absolute scales** - purpose-built scales for temperature, CO2, PM2.5, air quality, and more
- **Built-in relative scales** - general-purpose palettes that stretch to fit your data range
- **Fahrenheit support** - dedicated Fahrenheit variants for all built-in temperature scales
- **Custom color scales** - define your own absolute or relative scale in YAML
- **Visual editor** - configure scales, thresholds, and display options without editing YAML
- **Custom threshold editor** - build a color scale visually with add/remove steps and a color picker
- **Configurable legend** - below the grid, to its right, or hidden; a compact style for either position; control decimal places on tick labels
- **Small title option** - show the title as small text below the grid instead of the card header
- **Cell value labels** - optional numbers drawn in each cell, with text colour chosen for contrast against the background (opt-in)
- **Hide zero labels** - when labels are on, optionally omit the label if the value is 0
- **Min/max override** - lock the color range to fixed values for consistent comparisons
- **Cell detail popup** - click any cell for its time window and value; click elsewhere or press Escape to dismiss
- **Horizontal layout** - carpet-plot orientation with dates across the card, so a year of history fits a full-width section
- **Adjustable height** - pin the grid to a fixed height and let cells and date labels adapt, or set the card's rows in a sections view and it fills them exactly
- **History browser** - page back through history a screen at a time with the arrow controls
- **Adjustable time axis** - group hours into larger buckets and control how often the axis is labelled
- **Sensors without a `state_class`** - falls back to raw history for the days the recorder still keeps (beta)

---

## Installation

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=sxdjt&repository=ha-heatmap-continued&category=Lovelace)

---

## Quick Start

### Minimal Configuration

```yaml
type: custom:heatmap-card
entity: sensor.living_room_temperature
```

The card picks a title from the entity's friendly name, shows 21 days of history, and selects a color scale based on the entity's device class.

<img width="300" alt="Temperature heatmap" src="images/temperature.png">

### Energy Sensor Example

```yaml
type: custom:heatmap-card
entity: sensor.grid_power_usage
title: Grid Energy Usage
days: 20
data:
  min: 0
  max: 14
```

Setting `data.max` to a fixed value (such as your main fuse capacity in kW) keeps the color scale consistent across time periods.

<img width="300" alt="Grid energy heatmap" src="images/grid_usage.png">

### Net Energy Example (two entities)

When grid import and export are measured by separate sensors, combine them into a single net heatmap. `operation: difference` renders `entity` minus `secondary_entity` for each hour, so import-dominant hours read positive and export-dominant hours read negative.

```yaml
type: custom:heatmap-card
entity: sensor.grid_import
secondary_entity: sensor.grid_export
operation: difference
title: Net Grid Energy
scale: net energy
```

The `net energy` scale is diverging (blue for export, white near zero, red for import) and, with auto range, centers zero by widening the range symmetrically. Use `operation: sum` instead to add two entities (for example two circuits' consumption). Multi-entity combination is available in hourly and minute mode, not daily mode.

### Fluctuating "total" sensors (e.g. a live count)

`state_class: total` is meant for cumulative meters (energy, gas) but some integrations
also use it for a value that simply fluctuates and is allowed to decrease - for example a
sensor reporting how many aircraft, vehicles, or devices are currently in range. By
default the card treats every `total` entity as a meter and shows the change between
hours, which for a fluctuating sensor produces small, often negative, meaningless numbers.

Set `treat_as: measurement` to show the entity's actual per-hour value instead:

```yaml
type: custom:heatmap-card
entity: sensor.flightradar24_current_in_area
mode: hourly
treat_as: measurement
```

Only use this for a `total` sensor that genuinely fluctuates - applying it to a real meter
will show a running total per hour instead of usage per hour.

`treat_as: measurement` is for a *snapshot* value - "how many are in range right now" - not
for a sensor that reports *events since the last poll* (e.g. an "entered area" or "count"
sensor that resets toward zero between updates). For that shape, showing the last poll's
reading per hour undercounts any hour with more than one poll's worth of events; instead,
accumulate the events into a running total upstream (a `trigger`-based template sensor
feeding a `utility_meter`) and point the card at that - see
[#16](https://github.com/sxdjt/ha-heatmap-continued/issues/16) for a worked example.

Both entities must be recorded the same way: either both `state_class: measurement`, or both `total`/`total_increasing`. Mixing the two is not meaningful (one records hourly averages, the other hourly deltas), and the card shows an error instead of rendering. Energy sensors are converted to kWh automatically; for other device classes, make sure both entities use the same unit.

### Low-precision energy sensors (smoothing)

```yaml
type: custom:heatmap-card
entity: sensor.fridge_energy
mode: minute
smoothing: true
```

A meter that only reports in 0.01 kWh steps shows a light, steady load as a row of zeros
with an occasional 0.01 spike, because most 5-minute (or hourly) periods see no change in
the reading at all. `smoothing: true` shares each step out evenly across the flat stretch
before it, so four 5-minute cells ahead of a 0.01 kWh step show 0.0025 each instead of
0, 0, 0, 0.01. Totals are unchanged. The most recent flat stretch stays at zero, since its
step has not happened yet.

Applies to `total` and `total_increasing` entities in hourly and minute mode, and is
ignored for `measurement` entities and with `treat_as: measurement`. Cell values keep 6
decimal places while it is on, so the shares are not rounded away. Ported from the
original card's `high-res` branch.

### Sensors without a state_class

The card normally reads Home Assistant's long-term statistics, which are only kept for
sensors with a `state_class`. For a numeric sensor without one, it reads the sensor's raw
history instead and averages it into cells the same way statistics would (weighted by how
long each value held, with unavailable time left out). No configuration is needed.

Raw history only goes back as far as the recorder's `purge_keep_days` (10 days by default),
so with the default 21 days, or in daily mode, only the most recent days have colour. The
readings are always treated as measurements, and `secondary_entity` cannot be used with
such a sensor yet. Values are shown in the sensor's own unit.

For full history, give the sensor a `state_class` instead, either in its integration or with
`customize`; the card then switches to statistics on its own, from the day statistics begin:

```yaml
homeassistant:
  customize:
    sensor.ecowitt_pressure_absolute:
      state_class: measurement
```

### Horizontal (Carpet Plot) Example

```yaml
type: custom:heatmap-card
entity: sensor.outdoor_temperature
orientation: horizontal
days: 365
title: A Year of Temperature
```

Horizontal layout transposes the grid: dates run left to right and time of day runs top to
bottom. Because the range is on the horizontal axis, the card's height stays the same
whether you plot 21 days or 365 - which is what makes long ranges practical. Date labels
thin out automatically as columns get narrower, and re-adjust when the card is resized.

Best used in a full-width dashboard section.

### Daily Mode Example

```yaml
type: custom:heatmap-card
entity: sensor.outdoor_temperature
mode: daily
weeks: 12
aggregate: mean
```

Daily mode shows one cell per calendar day. Rows are weeks (Monday-Sunday); columns are labeled Mon-Sun using your locale. The `aggregate` option controls which daily statistic is used - `mean` is suitable for most sensors; use `min` or `max` to highlight daily extremes. Use `last` to plot each day's final hour value instead of an average, for sensors where the end-of-day reading is more representative than the daily mean (for example a heat pump COP). `last` reads the mean of the day's last recorded hour from long-term statistics, so older weeks stay populated; it is not the literal last raw sample (which statistics do not retain for measurement sensors).

### Minute Mode Example

```yaml
type: custom:heatmap-card
entity: sensor.house_power
mode: minute
days: 2
minute_interval: 5
```

Minute mode (shown as **High Res Mode** in the visual editor) is for fast-changing sensors. Each row is one clock hour and each column is a
slice of that hour (`:00`, `:05`, ... `:55`), built from Home Assistant's 5-minute
short-term statistics instead of the hourly long-term ones. Rows are labelled by hour, with
the date shown on each midnight row; in horizontal layout the hours run across the card
under one header per day, and the minutes run down the side. Click a cell for its exact
time window.

`minute_interval` groups the 5-minute statistics into larger cells: `5` (default), `10`,
`15`, `20` or `30`. Values are combined the same way as `time_interval` (averaged for
`measurement` sensors, summed for `total`/`total_increasing`).

**Minute mode only reaches back as far as your short-term statistics.** Home Assistant
keeps them for the recorder's `purge_keep_days`, which is 10 days by default; older rows
simply have no data. `days` defaults to `1` in minute mode and is capped at `31`. Each day
is 24 rows, so keep the range short in vertical layout or use `orientation: horizontal`.
The card refreshes every 5 minutes in this mode instead of every 10.

#### One row per day

```yaml
type: custom:heatmap-card
entity: sensor.house_power
mode: minute
minute_rows: day
days: 10
```

`minute_rows: day` lays minute mode out like hourly mode: one row per day, with the
day's 5-minute slices across it (288 cells, or fewer with `minute_interval`) under hour
headers. This is the layout of the original card's `high-res` branch, and suits looking at
daily patterns over a longer range. `days` defaults to `7` here and goes up to `365`, so if
you have raised `purge_keep_days` you can use all of it; days older than that come back
empty.

In this layout `display.time_labels` counts hours rather than cells. In horizontal layout
the times of day run down the side, and unless `display.height` is set each row is drawn
4px tall so the card stays a sensible height. Around daylight saving changes cells follow
the clock, as hourly mode does: the hour skipped in spring is blank, and the hour repeated
in autumn shares its cells (energy deltas are added together, so the day's total is
right).

### Cell Labels Example

```yaml
type: custom:heatmap-card
entity: sensor.solar_power
title: Solar generation heatmap
days: 21
display:
  labels: true
  hide_zero: true
  decimals: 0
```

Cell labels are **opt-in** (`display.labels: true`). Text colour is chosen automatically for contrast against the cell background. With `hide_zero: true`, readings that *display* as zero stay blank so idle hours stay uncluttered - the test is applied to the label after `decimals` rounding, so at `decimals: 2` a reading of `0.004` counts as zero. Labels are also suppressed automatically when the cells are too small to hold them; the width budget comes from the labels actually being drawn, so short labels survive narrower cells than long ones.

### Legend Example

```yaml
type: custom:heatmap-card
entity: sensor.outdoor_temperature
days: 14
display:
  height: 150
  legend: right
  compact: true
  title: below
```

`legend: right` puts the legend beside the grid, as tall as the cells, with the highest value at the top. It saves height on a short card; the grid gives up the width the legend needs. `compact: true` draws a thinner bar with small horizontal labels, below the grid or beside it, and leaves out labels that would overlap; the labels at both ends of the scale are always shown. It also shrinks the history navigation buttons from 24px to 18px, even with the legend hidden. In the visual editor both are under **Card elements** (the switch is **Compact legend and navigation**).

`title: below` (under `display`) replaces the large card header with the title in small text, centred under the grid at the bottom of the card. The text is the card's `title`, or the entity's friendly name when none is set, so it can also name a two-entity card. In the visual editor it is the **Title position** choice under the title box.

### Card Height

By default the card is as tall as its content. To line it up with the cards beside it in a
sections view, give it a number of rows in the card's **Layout** tab. The card then fills
exactly that height: the title, navigation, legend and labels keep their size and the grid
takes the rest. In YAML that is `grid_options`:

```yaml
type: custom:heatmap-card
entity: sensor.outdoor_temperature
orientation: horizontal
days: 7
grid_options:
  columns: 12
  rows: 3
display:
  legend: right
  compact: true
  title: below
```

While rows are set, `display.height` is not used. Rows are never drawn less than 1px
tall, so a grid with more rows than the space has pixels (a year of days in two rows, say)
runs past the bottom of the card. Give it more rows, fewer `days`, or a larger
`time_interval`.

Without set rows (and in the masonry view), `display.height` sets the height of the grid's
rows in pixels, exactly: `display.height: 48` draws 48px of rows. Versions up to
2026.11.30-beta.1 drew each row 2px taller than its share (a 24-row grid set to 48 came
out 96px tall) and could only change size in steps of one pixel per row, so a card that
used `display.height` before is now shorter.

---

## Time Axis

By default each cell covers one hour. `time_interval` groups hours into larger cells,
which reduces noise and makes long ranges easier to read:

```yaml
type: custom:heatmap-card
entity: sensor.outdoor_temperature
orientation: horizontal
days: 90
time_interval: 2      # each cell covers two hours; 12 rows instead of 24
```

Allowed values are whole divisors of 24 (`1`, `2`, `3`, `4`, `6`, `8`, `12`, `24`) so every
cell covers the same span. How values are combined depends on the entity: sensors recording
a `measurement` (temperature, humidity) are averaged over the bucket, while `total` and
`total_increasing` sensors (energy, rainfall) are summed, since their hourly values are
increments. Wind direction (`measurement_angle`) is averaged around the circle, so
350° and 10° give 0°. Hours with no data are skipped rather than counted as zero; a cell is blank only
when nothing at all was recorded in its window. Hourly mode only - daily mode's axis is the
days of the week, and minute mode has its own `minute_interval` (see
[Minute Mode](#minute-mode-example)).

Axis labels are placed automatically: horizontal layout fits as many as the height allows,
vertical layout labels every four hours. Override with `display.time_labels`, which draws a
label every Nth slot:

```yaml
display:
  time_labels: 3      # label every 3rd slot on the time axis
```

---

## Browsing History

The controls above the grid page through history a screen at a time:

- **Left arrow** - move back one full window (`days` in hourly and minute mode, `weeks` in daily mode)
- **Right arrow** - move forward again; disabled once you are back at the present
- **Now** - jump straight back to the present; only shown while you are viewing the past

The label between the arrows shows the range currently on screen. While you are browsing
history the card stops its periodic refresh, since a past window cannot change, and resumes
once you return to the present. Paging is reset whenever the card's configuration changes.

How far back you can go depends on how much history your recorder has kept. Past the end of
your retained data the card simply shows no data rather than erroring.

Hide the controls with `display.navigation: false`, or make them smaller with `display.compact: true`.

---

## Configuration

### Card Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `entity` | string | **required** | Entity ID to display |
| `aggregate` | string | `mean` | Daily aggregate statistic: `mean`, `min`, `max`, or `last` (daily mode). `last` = final hour's value of each day |
| `data` | object | - | Data range configuration (see below) |
| `days` | number | `21` (`1` in minute mode, `7` with `minute_rows: day`) | Days of history to show (hourly mode: 1-365; minute mode: 1-31, or 1-365 with `minute_rows: day`) |
| `device_class` | string | From entity | Device class to pick the default scale with when the entity has none of its own (the entity's own device class wins) |
| `display` | object | - | Display options (see below) |
| `minute_interval` | number | `5` | Minutes per cell: `5`, `10`, `15`, `20` or `30` (minute mode only) |
| `minute_rows` | string | `hour` | Minute mode rows: `hour` (one row per clock hour) or `day` (one row per day, see [One row per day](#one-row-per-day)) |
| `mode` | string | `hourly` | Heatmap granularity: `hourly`, `daily`, or `minute` (rows are hours, see [Minute Mode](#minute-mode-example)) |
| `operation` | string | `difference` | How to combine the two entities: `difference` (`entity` - `secondary_entity`) or `sum` |
| `orientation` | string | `vertical` | Grid layout: `vertical` (dates down the side) or `horizontal` (dates across, carpet plot) |
| `scale` | string or object | Auto (by device class) | Built-in scale name or custom scale definition |
| `secondary_entity` | string | - | Optional second entity to combine per cell (hourly and minute mode) |
| `smoothing` | boolean | `false` | Spread each step of a low-precision `total`/`total_increasing` sensor over the flat stretch before it (hourly and minute mode) - see [Low-precision energy sensors](#low-precision-energy-sensors-smoothing) |
| `time_interval` | number | `1` | Hours per cell on the time axis: `1`, `2`, `3`, `4`, `6`, `8`, `12` or `24` (hourly mode only) |
| `title` | string | Entity friendly name | Card title; `title: null` hides the header (the editor's Show title switch) |
| `treat_as` | string | - | Set to `measurement` for a `state_class: total` entity that fluctuates (e.g. a live count) rather than accumulates (e.g. an energy meter) - see below |
| `weeks` | number | `12` | Weeks of history to show (daily mode, 1-52) |

### Data Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `data.min` | number or `auto` | Auto | Minimum value for the color scale |
| `data.max` | number or `auto` | Auto | Maximum value for the color scale |

### Display Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `display.compact` | boolean | `false` | Thin legend with small flat tick labels, in either position; labels that would overlap are left out. Also shrinks the navigation buttons to 18px |
| `display.decimals` | number | Auto | Fixed decimal places (0-10) for cell labels and legend tick labels |
| `display.height` | number | Auto | Height in pixels of the grid's rows (not counting the header row above them); the rows share it exactly and date labels adapt. Not used when the card's rows are set in a sections view (see [Card Height](#card-height)) |
| `display.hide_zero` | boolean | `false` | When labels are on, omit the label if the value displays as 0 |
| `display.labels` | boolean | `false` | Show numeric values inside each cell (opt-in) |
| `display.legend` | boolean or string | `true` | Where the color scale legend goes: `bottom` (or `true`), `right`, or `false` to hide it |
| `display.navigation` | boolean | `true` | Show the history navigation controls above the grid |
| `display.time_labels` | number | Auto | Label every Nth slot (1-24) on the time axis (every Nth hour with `minute_rows: day`); omit to let the card choose |
| `display.title` | string | `header` | `below` shows the title as small centred text at the bottom of the card instead of the card header; `title: null` still hides it |

---

## Built-in Scales

Scales are selected automatically based on `device_class`, but can be set explicitly with the `scale` option.

### Absolute Scales

Absolute scales map colors to specific values, regardless of the data range. Temperature
scales convert their steps to the sensor's own unit (°C or °F); other units are fixed.
The last column shows the device class that selects the scale automatically; the others
have to be named with `scale`. Any other device class gets `stoplight`.

| Scale Name | Units | Auto-selected for |
|------------|-------|--------------|
| `carbon dioxide` | ppm | carbon_dioxide |
| `indoor temperature` | °C | - |
| `indoor temperature f` | °F | - |
| `nitrogen dioxide eaqi` | µg/m³ | - |
| `outdoor temperature` | °C | temperature |
| `outdoor temperature f` | °F | - |
| `ozone eaqi` | µg/m³ | - |
| `pm10 eaqi` | µg/m³ | - |
| `pm25` | µg/m³ | pm25 |
| `pm25 eaqi` | µg/m³ | - |
| `sulphur dioxide eaqi` | µg/m³ | - |

### Relative Scales

Relative scales stretch from your minimum value to your maximum value. They work with any sensor.

| Scale Name | Description |
|------------|-------------|
| `black hot` | White to black |
| `blue hot` | Near-black to blue to pale blue |
| `colorbrewer 5cl bugn` | ColorBrewer blue-green |
| `colorbrewer 5cl bupu` | ColorBrewer blue-purple |
| `colorbrewer 5cl rdpu` | ColorBrewer red-purple |
| `colorbrewer 5cl ylorbr` | ColorBrewer yellow-orange-brown |
| `green hot` | Near-black to green to pale green |
| `iron red` | Black to yellow via red |
| `net energy` | Diverging blue-white-red for signed values (e.g. net grid energy) |
| `red hot` | Near-black to red to pale red |
| `stoplight` | Green to red (**default** when no device-class scale applies) |
| `white hot` | Black to white |

The `hot` scales are named for what the *highest* values look like, following the
thermal-imaging convention.

### Retired Scales

These scale names were removed but still work - they resolve to a replacement rather than
erroring, so existing dashboards keep rendering:

| Retired name | Now renders as |
|--------------|----------------|
| `outdoor temperature oceanic` | `outdoor temperature` |
| `outdoor temperature oceanic f` | `outdoor temperature f` |
| `wikipedia climate cool2` | `outdoor temperature` |
| `wikipedia climate cool2 f` | `outdoor temperature f` |

---

## Custom Color Scales

### Via the Visual Editor

The visual editor includes a threshold editor that lets you build custom scales without touching YAML:

- Pick **Custom**, the first option in the Scale dropdown. The steps start from the scale you
  had selected: a fixed scale (such as outdoor temperature) is copied value for value, in your
  sensor's unit, and an auto-range scale (such as stoplight) keeps its colours, spread across
  the range your sensor actually covered over the configured days. Without usable data the
  steps start at 0 / 50 / 100.
- Choose **Fixed thresholds** (absolute) or **Auto-range** (relative)
- Add or remove color steps; set values for fixed scales. Each value shows the unit the grid
  uses, and the steps re-sort by value when you leave a box.
- Pick a built-in scale in the same dropdown to go back to it

Every sensor gets the Scale dropdown, including ones without a device class.

### Via YAML

Custom scales are defined as an object with a `type` and a list of `steps`. Without a
`type` the scale is `relative`.

**Relative scale** (colors stretch across your data range):

```yaml
type: custom:heatmap-card
entity: sensor.solar_power
data:
  max: 4.8
scale:
  type: relative
  steps:
    - value: 0
      color: '#000000'
    - value: 0.5
      color: '#FFFF00'
    - value: 1
      color: '#FF00FF'
```

**Absolute scale** (colors map to specific values):

```yaml
type: custom:heatmap-card
entity: sensor.living_room_temperature
scale:
  type: absolute
  steps:
    - value: 10
      color: '#0000FF'
    - value: 20
      color: '#00FF00'
    - value: 30
      color: '#FF0000'
```

---

## Contributing

Issues and pull requests welcome on [GitHub](https://github.com/sxdjt/ha-heatmap-continued).

## License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for full details.
