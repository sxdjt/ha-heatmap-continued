# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [2026.12.3] - 2026-12-03

Stable release of the 2026.12.3-beta.1 pre-release (details in its entry below): the column of labels on the left is only as wide as its labels, and hour labels get ticks instead of dots (#24). Thanks to @gcoan for the report and testing.

## [2026.12.3-beta.1] - 2026-12-03 (pre-release)

The column of labels on the left is only as wide as its labels, so the grid gets the space.

### Changed
- The column of labels on the left is now only as wide as its labels (#24, reported by @gcoan). It used to be 50px whatever it held, so the hour labels of a horizontal card ("00" to "23") left a wide gap before the cells. The space goes to the grid: about 30px more on a horizontal card, and about 10px on a vertical one. In horizontal layout the "Time" heading above the hours is no longer shown (screen readers still announce it), since it was wider than the hours themselves. The compact legend and the small title below the grid follow the new width.
- The dots between the hour labels of a horizontal card are replaced by a short tick beside each label, against the cells, like the marks on the legend. Next to the cells the dots made a busy dotted line; the tick also shows which row a label belongs to when the text is taller than the row.

### Fixed
- With `display.height` set, or rows set in a sections view, the hour labels of a horizontal card sat at the far left of their column instead of next to the cells.

## [2026.11.30] - 2026-11-30

Stable release of the 2026.11.29-beta.1, 2026.11.30-beta.1 and 2026.11.30-beta.2 pre-releases (details in their entries below): the legend beside the grid and a compact legend (#22), a small title below the grid, shorter navigation buttons, filling the rows set in a sections view, and an exact `display.height` (#23). Thanks to @gcoan for the reports and testing.

## [2026.11.30-beta.2] - 2026-11-30 (pre-release)

The card can fill the height it is given in a sections view, and `display.height` is now exact.

### Added
- The card fills the height of its slot when it has a set number of rows in a sections view (#23, reported by @gcoan). Set rows in the card's Layout tab (`grid_options.rows` in YAML) and the card is exactly that tall, so it lines up with the cards beside it: the title, navigation, legend and labels keep their size and the grid takes the rest. Before, the rows were ignored: the card kept its own height and left a gap or ran into the card below. Without set rows the card still takes the height of its content (#19). While rows are set, `display.height` is not used; the visual editor says so under the Grid height box.

### Changed
- `display.height` is now the exact height of the grid's rows. Each row used to be drawn 2px taller than its share (the browser's default cell padding), and the share was rounded down to whole pixels, so a 24-row grid set to 47 came out 72px tall and one set to 48 came out 96px: nothing in between could be reached. **A card that sets `display.height` will be shorter than before**, by about 2px per row; raise the value to get the old size back. Horizontal `minute_rows: day` cards without `display.height` keep their size (4px rows; the README said 2px).

### Fixed
- Axis labels overlapped in short grids. The spacing was worked out against the whole table, header row included, which in a short grid made room for more labels than fit.
- After the grid was rebuilt (the legend moved between the bottom and the side in the editor preview, or an entity that was missing turned up), the card went on measuring the old grid, so axis labels and a side legend stopped adapting to its size.

## [2026.11.30-beta.1] - 2026-11-30 (pre-release)

Shorter, filled history navigation buttons, and a compact navigation row.

### Changed
- `display.legend_compact` from 2026.11.29-beta.1 is renamed `display.compact`, since it now compacts more than the legend. The old key gives a config error naming the new one.
- History navigation controls are shorter and easier to see: the buttons are 24px instead of 30px with a filled background in the theme's secondary background color, and the gap under the row is halved (#23). The row now takes about 28px instead of 38px.
- `display.compact: true` also shrinks the navigation buttons to 18px (the row takes about 24px), with or without a legend (#23). The visual editor's switch is now "Compact legend and navigation", shown unless both the legend and the navigation are hidden.

## [2026.11.29-beta.1] - 2026-11-29 (pre-release)

Compact dashboard options: the legend beside the grid, a compact legend, and a small title below the grid.

### Added
- `display.legend: right` puts the legend beside the grid instead of below it, as tall as the cells, with the highest value at the top (#22). `true` and `false` work as before; `bottom` is the same as `true`.
- `display.legend_compact: true` draws a compact legend in either position: a thinner bar with small horizontal labels. Labels that would overlap are left out; both ends of the scale are always labelled.
- Visual editor: the "Show legend" switch is now a Legend choice (Below the grid, Right of the grid, Hidden) with a "Compact legend" switch.
- `display.title: below` shows the title as small centred text at the bottom of the card instead of the large card header (#23). The text is the card's `title`, or the entity's friendly name. Visual editor: a "Title position" choice under the title box.

## [2026.11.28] - 2026-11-28

Stable release of the 2026.11.26-beta.1 pre-release (details in its entry below). The README option tables now list required options first, then the rest A-Z.

## [2026.11.26-beta.1] - 2026-11-26 (pre-release)

### Added
- Visual editor: a "Show title" switch. Off hides the card header (stored as `title: null`, which already worked in YAML); the title box is hidden while it is off.

### Fixed
- `device_class` in the config was ignored. It now picks the default scale for an entity without a device class of its own, and the visual editor's "Treat as temperature" switch converts the scale to a °F sensor's unit instead of showing °C steps.
- CO2 (`carbon_dioxide`) and PM2.5 (`pm25`) sensors pick the `carbon dioxide` and `pm25` scales again; since 2026.10.9 they got `stoplight`.
- The visual editor listed the `colorbrewer 5cl rdpu` scale as "ColorBrewer 5-class BuPu", the same name as the real BuPu scale.
- Wind direction sensors (`state_class: measurement_angle`) showed "Unknown state_class" in hourly and minute mode, and the visual editor warned that they keep no statistics. They now render like measurements, and `time_interval` / `minute_interval` average them around the circle (350° and 10° give 0°, not 180°).
- An entity that does not exist yet (Home Assistant still starting, renamed, or a typo) left the card blank with errors in the browser console. The card now says "Entity not available" and loads by itself once the entity appears.
- After saving an edit, the dashboard card kept its old title, scale and data until the next state change anywhere in Home Assistant. It now reloads straight away.
- Paging quickly through history could leave an older page's data on screen, if its answer arrived after the newer page's.
- After switching dashboard views and back, axis labels stopped thinning out when the card was resized.
- With an auto-range scale, a sensor that held one value for the whole window (or `data.min` equal to `data.max`) drew every cell grey. Such cells now take the middle colour of the scale.
- Visual editor: clearing the Minimum or Maximum box stored an invalid number and the preview showed a configuration error. A blank or non-numeric entry is now ignored, as it already was for step values.
- Visual editor: a custom scale written in YAML without a `type` was shown as "Fixed thresholds" with value boxes, while the card draws it as auto-range. The editor now shows it as auto-range too.

## [2026.11.12] - 2026-11-12

Accessibility improvements (keyboard, screen reader and contrast).

### Fixed
- Keyboard: the grid is reachable with Tab; arrow keys, Home and End move between cells, Enter or Space shows the value, Escape closes it.
- Screen readers: the focused cell announces its time window and value.
- Visual editor: no false required markers; step colors can be typed, with an error for invalid colors; links meet contrast requirements; focus moves to Add threshold after removing a step.

## [2026.11.10] - 2026-11-10

Supersedes the 2026.11.10-beta.1 to 2026.11.10-beta.4 pre-releases; everything below is the
combined change against 2026.11.9. Problems found and fixed during that beta cycle are not
listed separately, since none of them reached a stable release.

### Added
- Sensors without a `state_class` now show data. Home Assistant keeps no long-term statistics for them, so the card used to stay empty; it now reads their raw history instead and averages it into cells the same way statistics would. Raw history only goes back as far as the recorder's `purge_keep_days` (10 days by default), so older days stay empty, and "No data" now says why. Works in hourly, minute and daily mode. Such a sensor cannot be combined with a `secondary_entity` yet; the card and the editor both say so.
- "Custom" is now the first option in the visual editor's Scale dropdown, and the step editor opens below it rather than replacing it; picking a built-in scale in the same dropdown goes back. The "Use custom thresholds" and "Back to preset scales" links are gone.
- A new custom scale starts from the scale that was selected instead of a fixed 0 / 50 / 100: a fixed-value scale is copied in the sensor's unit, and an auto-range scale keeps its colours, placed across the range the sensor actually covered over the configured days (hourly usage for energy and other meters). 0 / 50 / 100 remains the fallback when there is no usable data.
- Custom step values show the unit the grid uses.

### Changed
- The editor's warning that a sensor without a `state_class` will show no results is now an info note explaining the raw-history fallback and its 10-day reach.

### Fixed
- The Scale dropdown, and with it custom scales, was missing from the visual editor for sensors without a device class.
- Custom scale steps entered out of order, in the editor or in YAML, produced wrong colours. Steps are now sorted by value; the editor re-sorts them when you leave a value box, and adds a new step above the highest one instead of at 0.
- The editor showed no scale selected, and the docs and range controls of the stoplight scale, for a card without a `scale:` set; it now shows the scale actually in use, e.g. outdoor temperature for a temperature sensor.
- Unticking "Infer from the sensor data" under Range set the bound to 0, so a maximum had to be typed in again (#21, reported by @spikeygg). It now fills in the sensor's actual minimum or maximum over the configured days, rounded to tidy numbers, and the greyed-out boxes show that value beforehand instead of a fixed 0 and 100. Without usable data it falls back to 0 and 100.
- The two Range boxes are now labelled Minimum and Maximum (#21).
- Visual editor accessibility (WCAG 2.1 AA):
  - Switches and checkboxes now have accessible names; screen readers announced them unnamed. The two "Infer from the sensor data" checkboxes are named for the bound they control.
  - The Minimum and Maximum boxes are tied to their labels, and every control in a custom step row is named after its step ("Color for step 2", "Remove step 2").
  - "+ Add threshold" is a button rather than a link, so Space works on it.
  - The High Res Mode help beside Mode was hover-only. The icon is now a button that shows the text below the row, so it can be read with a keyboard, on touch and by screen readers; hovering still shows it as before.
  - Number box borders and colour swatches have a visible edge (3:1), so a white step colour no longer vanishes on a light card.

## [2026.11.9] - 2026-11-09

Supersedes the 2026.11.9-beta.1 pre-release; no changes since.

### Fixed
- Temperature sensors whose unit is changed per entity showing in the wrong unit (#20, reported by @spikeygg). The card always asked Home Assistant for temperatures in the system-wide unit, so a sensor set to °C on a °F install (CPU or GPU temperatures, for example) was converted and shown in °F, legend included. The card now uses the sensor's own °C or °F unit for both the data and the colour scale. Sensors in any other unit, Kelvin included, still follow the system-wide unit.

### Changed
- The visual editor's "Temperature F/C" switch is now labelled "Treat as temperature". It only appears for sensors without a device class, and it makes the card treat the sensor as a temperature; it never chose a unit.

## [2026.11.8] - 2026-11-08

Supersedes the 2026.11.8-beta.1 pre-release; no changes since.

### Fixed
- Cards overlapping each other, or leaving a gap below, in the sections view (#19, reported by @spikeygg). The card estimated its height as a whole number of grid rows, and the estimate was off by part of a row: too short when a title was shown, so the legend ran into the next card, and too tall without one. The card now reports `rows: auto` and takes the height of its content, whatever the title, range, legend or layout. As a result its height can no longer be dragged in the Layout tab. Use `display.height` to set the grid height instead.

## [2026.11.4] - 2026-11-04

### Fixed
- Updated to support visual editor changes in 2026.11

## [2026.10.9] - 2026-10-09

Supersedes the 2026.9.26-beta.1, 2026.9.28-beta.1, 2026.10.8-beta.1 and 2026.10.9-beta.1
pre-releases; everything below is the combined change against 2026.9.6. Problems found and
fixed during that beta cycle are not listed separately, since none of them reached a stable
release.

### Added
- Minute mode (`mode: minute`, "High Res Mode" in the visual editor, with an info icon
  explaining it) for fast-changing sensors (requested in #17 by @caiusseverus).
  Rows are clock hours and columns are 5-minute slices of the hour, read from Home
  Assistant's 5-minute short-term statistics. `minute_interval` groups them into 10, 15, 20
  or 30-minute cells. Works in both layouts and with `secondary_entity`. Short-term
  statistics are only kept for the recorder's `purge_keep_days` (10 days by default), so
  `days` defaults to 1 in this mode and is capped at 31; paging back past the retained data
  says so instead of showing a bare "No data". Refreshes every 5 minutes instead of 10.
  Tooltips and legend ticks show 3 decimals, since 5-minute energy deltas are small.
- `minute_rows: day` for minute mode: one row per day with the day's 5-minute slices
  across it under hour headers, the layout of the original card's `high-res` branch
  (#17, as requested by @caiusseverus). `days` defaults to 7 in this layout and accepts up
  to 365 for users who keep short-term statistics longer. Works in both orientations, with
  `minute_interval`, `secondary_entity` and the history browser. The visual editor offers
  it as a "Rows" choice in High Res Mode. `display.time_labels` counts hours in this
  layout, and horizontal layout defaults to 2px rows unless `display.height` is set.
- `smoothing: true` for `total`/`total_increasing` sensors in hourly and minute mode, also
  from the `high-res` branch: each step of a low-precision meter is shared evenly across
  the flat stretch before it, so a 0.01 kWh step after three idle 5-minute periods reads as
  four cells of 0.0025 instead of 0, 0, 0, 0.01. Totals are preserved. Unlike upstream it
  never throws, does not round sums to 0.01, and keeps 6 decimals on cell values so the
  shares survive (at 2 decimals hourly smoothing would have shown nothing). The visual
  editor shows it as a switch for total/total_increasing entities only.
- `treat_as: measurement` override for `state_class: total` sensors that fluctuate rather
  than accumulate (e.g. entity counts), so their heatmap no longer computes meaningless
  deltas (#16). Cells grouped with `time_interval` or `minute_interval` average these
  readings rather than summing them.

### Changed
- The editor's "Device class" picker (shown only when the entity has no `device_class`
  attribute of its own) is now a "Temperature F/C" toggle instead of a dropdown.
  `DEVICE_CLASSES` only ever carried special behaviour for `temperature` (Fahrenheit/Celsius
  unit conversion) - every other listed class was a no-op default-scale placeholder, so the
  dropdown implied a broader device_class picker than the card actually acts on. Any
  device_class is still valid in YAML; this only changes what the visual editor offers.


## [2026.9.6] - 2026-09-06

### Added
- Optional per-cell value labels via `display.labels` (requested and contributed by @caitotheonlypotato, #14 and #15). Off by default, so existing cards are unchanged. Each label's text colour is picked for whichever of light or dark contrasts better against that cell's own colour, so labels stay readable across a whole scale rather than only at one end. The cell background stays on `currentcolor` and the label sits in an inner span, which is what keeps blank cells blank.
- `display.hide_zero` blanks the label on readings that display as zero, keeping idle hours uncluttered on sensors that sit at zero most of the time. The test is applied after `decimals` rounding, so a reading of `0.004` shown at two decimal places counts as zero rather than drawing "0.00".
- `display.decimals` now sets the decimal places for cell labels as well as legend ticks.
- Labels are suppressed automatically when the cells are too small to hold them, measured against the grid's real size rather than an assumed one. The width budget is derived from the labels actually being drawn, so a two-character reading survives a cell that a longer label could not - a single worst-case threshold hid labels on the default hourly layout at ordinary dashboard widths.

## [2026.9.3] - 2026-09-03

Supersedes the beta.1 through beta.5 pre-releases; everything below is the combined
change against 2026.9.1. Problems found and fixed during that beta cycle are not listed
separately, since none of them reached a stable release. The two exceptions are the
layout fixes at the end of "Fixed", which are reported against beta.4 and so are worth
calling out for anyone already testing it.

### Added
- Horizontal ("carpet plot") layout via `orientation: horizontal` (requested in #13 by @tomlut). The grid is transposed so dates run across the card and time of day runs down it. Because the range sits on the horizontal axis, card height no longer grows with the number of days - a 365-day heatmap is the same height as a 21-day one, which is what made long ranges impractical before. Suits full-width dashboard sections. The default `vertical` layout is unchanged.
- History browser (requested in #1 by @x-andrewx). Arrow controls above the grid page back through history one full window at a time, with a range label and a "Now" button to return to the present. Follows the navigation pattern already used by ha-weather-heatmap-card. Periodic refresh is suspended while browsing the past and resumes on return. Shown by default; hide with `display.navigation: false`.
- `time_interval` groups the time axis into multi-hour cells (`1`, `2`, `3`, `4`, `6`, `8`, `12` or `24` - whole divisors of 24, so every cell covers the same span). `measurement` entities are averaged over each bucket and `total`/`total_increasing` entities are summed, since their hourly values are increments. Hours with no data are skipped rather than counted as zero. Hourly mode only.
- `display.height` sets a fixed pixel height for the grid. Cell heights are divided evenly within it, so a long range can be pinned to a sensible size in either layout.
- `display.time_labels` sets how often the time axis is labelled. Previously the interval was fixed at four hours in vertical layout and computed from the available height in horizontal layout, with no way to override either.
- Axis labels thin out automatically when there is not enough room to draw them all, and re-adjust when the card is resized. The grid is measured with a `ResizeObserver` rather than assuming a size. Skipped positions on the time axis are marked, so a thinned axis cannot be mistaken for one with larger cells.
- `getGridOptions()`, so the sections view can size and resize the card. Without it Home Assistant reported "This card does not fully support resizing yet and may not display correctly with custom sizes" on the Layout tab. Sizing follows the configured range, `time_interval` and `display.height`; horizontal layout asks for more width by default, since its whole range runs along that axis. No maximum is set, so resizing stays the user's call.
- Three single-hue color scales: `red hot`, `blue hot` and `green hot`. Each ramps near-black through a saturated hue to a pale tint. Named for what the highest values look like, matching the existing `black hot` / `white hot` convention.

### Changed
- **The default color scale is now `stoplight` (was `iron red`).** This affects any card that does not set `scale` explicitly and whose entity has no device-class-specific default - most non-temperature sensors. Configuration is unaffected and nothing breaks; those cards simply render in the new palette. Set `scale: iron red` to keep the previous appearance.
- Removed four rarely used built-in scales: `outdoor temperature oceanic`, `outdoor temperature oceanic f`, `wikipedia climate cool2` and `wikipedia climate cool2 f`. **Existing configurations keep working** - these names now resolve to `outdoor temperature` (or its Fahrenheit variant) instead of raising an unknown-scale error. They no longer appear in the editor's scale picker.
- Reorganised the visual editor into collapsible Data, Appearance and Card elements sections. The entity picker and card title stay at the top, outside the panels.
- The custom scale type picker now uses `ha-selector` instead of the deprecated `ha-select` + `mwc-list-item` pair, which stopped rendering when Home Assistant migrated from MWC to MD3. This was the last such usage in the card.

### Fixed
- Date labels mixed three- and four-letter month abbreviations, showing "20 Dec" beside "01 Sept" on the same axis. Intl is uneven here: en-GB abbreviates only September to four letters, and es and ru are similar. Month names are now trimmed to three letters, which affects the history navigator, the row titles and the horizontal date headers. Locales where trimming would make two months identical keep their own abbreviations instead - French "juin" and "juil." would both become "jui" - and non-Latin scripts are left alone.
- README listed `wikipedia climate cool2` and `wikipedia climate cool2 f` as relative scales when the code defined them as absolute. Both have been retired, and the scale tables are now checked against the code.
- Vertical layout at automatic height: rows whose date label had been thinned away collapsed to slivers, while labelled rows kept their full height (reported in #1 by @tomlut). A row title with no text generates no line box, so those rows contributed no height of their own; setting `display.height` masked it, because that path sizes every cell explicitly. Each row now reserves the space for a label whether or not it draws one. As a result the grid grows to fit all its rows at automatic height, so dates no longer thin out in vertical layout - use `display.height` when a compact card matters more than a full set of labels.
- Horizontal layout painted hours that have not happened yet as though they read zero (reported in #1 by @tomlut). To keep its columns aligned, that layout emits a cell for every slot, and cells with no reading were still run through the color scale, which maps a missing value onto the bottom of the range. They are now left blank, matching vertical layout. The same fix blanks gaps in the middle of a series, which were misrepresented the same way in both layouts.

### Known limitation
- Card height does not drive data granularity: a short card thins the axis labels but does not switch to larger time buckets. Set `time_interval` explicitly for coarser cells.

## [2026.9.1] - 2026-09-01

### Fixed
- The cell detail popup could not be dismissed, leaving a page refresh as the only way to clear it (reported in #12 by @tomlut). The only exit was clicking the exact same cell again, and the selection outline overhangs its neighbours by roughly 8px, so clicks that appear to land on the selected cell often hit an adjacent one and just moved the popup. Clicking anywhere outside the grid, clicking the popup itself, or pressing Escape now closes it.

### Changed
- `npm test` runs the suite again. The script passed a bare `test/` directory to `node --test`, which current Node treats as a module path rather than a directory to search, so the script failed to start. It now passes an explicit `test/*.test.js` glob, which also stops the shared `test/helpers/load-card.js` helper from being executed as if it were a test file.

Note: the second request in #12 (horizontal/carpet-plot layout, auto-sizing cells, adaptive date label density) is not part of this release. It is tracked separately in #13.

## [2026.7.25] - 2026-07-25

### Changed
- **Documented retroactively (2026-09-01): configuration validation became strict in this release.** `setConfig` now raises a configuration error instead of rendering when it sees `days` outside 1-365 or non-integer, `weeks` outside 1-52 or non-integer, `data.min`/`data.max` set to NaN or Infinity, a `scale:` naming a built-in that does not exist (previously this crashed later, at render), or a custom scale with fewer than two steps or an invalid color. Configurations that were malformed but previously rendered anyway will now show an error on the card. If a card started erroring after upgrading to 2026.7.25 or later, check these fields. Also part of this change: scale documentation text is escaped rather than injected as raw HTML, and GitHub Actions dependencies are pinned by commit SHA.

### Fixed
- Visual editor showed a spurious "Unknown entity selected" warning under the primary entity picker on recent HA versions (reported in #10 by @gcoan). The primary `ha-entity-picker` passed `includeDomains` as a string (`"sensor"`) rather than the string array (`["sensor"]`) HA expects, so the selected entity was excluded from the picker's valid-item list. The heatmap itself was unaffected. The primary picker now matches the secondary picker's array form.
- Statistics fetch failures are no longer silently swallowed. The `recorder/statistics_during_period` calls in both hourly and daily mode had no rejection handler, so a WebSocket/HA error (or an unexpected `state_class` throwing inside the handler) became an unhandled promise rejection that left the card blank or stale with no feedback. These paths now surface an error message in the card and log the underlying error to the console.
- Multi-entity: when the secondary entity returned no statistics at all, a `measurement` pairing blanked every cell and hid the primary entirely. The card now falls back to rendering the primary grid, matching the energy path where a missing secondary already counts as 0.
- Daily `last` aggregate: sort the hourly statistics defensively before the last-hour-wins reduction, so the correct final hour is used even if the statistics API ever returns rows out of order.

## [2026.7.15] - 2026-07-15

### Added
- Daily mode: new `last` aggregate option, which plots each day's final hour value. Useful for sensors where the end-of-day reading represents performance better than an average (for example a heat pump COP). It reads the mean of the last recorded hour from long-term statistics, so history stays intact indefinitely (unlike a literal last raw reading, which is only retained for the recorder purge window). Requested in #4 by @PutoPunko.

## [2026.7.14] - 2026-07-14

First stable release of multi-entity net heatmap support (previously in the `2026.7.7-beta.1` and `2026.7.8-beta.2` prereleases).

### Added
- Multi-entity support (hourly mode): set an optional `secondary_entity` and `operation` (`difference` or `sum`) to render the per-hour combination of two entities. Enables net-energy heatmaps such as grid import minus export without a template sensor. The two entities are aligned by calendar day and hour, so differing history ranges are handled; for energy (`total`/`total_increasing`) missing cells count as 0, while for measurement entities a gap on either side yields no value.
- New `net energy` diverging color scale (blue-white-red) for signed results. With auto range, a difference centers zero on white by widening the range symmetrically. The visual editor suggests this scale automatically when a secondary entity is combined with `difference`.

### Changed
- Switched to CalVer versioning (`YYYY.M.D`).

### Fixed
- Card picker preview was blank: added missing `getStubConfig()` static method. Selects a recorder-tracked sensor (with `state_class`) when available, falling back to any sensor, so the picker renders a live preview.
- Multi-entity: combining entities from different state_class families (measurement vs total/total_increasing) silently rendered zeros or NaN, since both entities are processed with the primary's state_class. The card now shows an error message and the visual editor shows a warning for incompatible pairings.
- Editor: switching to daily mode while a secondary entity was configured produced an error card, with the secondary entity picker hidden and no way to recover from the UI. Switching to daily mode now clears the multi-entity options (combination is hourly-only).

## [1.2.0] - 2026-06-04

### Added
- Card suggestion support for HA 2026.6+: the card now appears in the "Community" section of the card picker when the user selects a sensor with a `state_class` attribute (confirming the recorder tracks its history, which the heatmap requires to be meaningful).

## [1.1.2] - 2026-05-14

### Fixed
- Legend tick marks were misaligned with the gradient bar due to a stray `left: -10px` offset on the tick container.

## [1.1.1] - 2026-05-13

### Fixed
- Replace deprecated `ha-textfield` with `ha-selector` in visual editor for compatibility with HA 2026.5.1+. Affected: range min/max inputs, card title, days/weeks, and legend decimals fields.

## [1.1.0] - 2026-04-21

### Added
- Daily heatmap mode: set `mode: daily` to view day-level aggregates instead of hourly data
  - `weeks` option controls how many weeks of history to show (default: 12)
  - `aggregate` option selects the daily statistic: `mean` (default), `min`, or `max`
  - Rows represent weeks (Monday-Sunday); columns are days of the week with locale-aware labels
  - Tooltip shows the exact calendar date for each cell
  - Visual editor exposes mode, weeks, and aggregate controls
- Thanks to @spikeygg for the feature suggestion

### Fixed
- First-date data loss in hourly mode: the oldest calendar date in the fetched history was always silently dropped. Both `calculate_measurement_values()` and `calculate_increasing_values()` had a `prevDate !== null` guard on the row-creation branch that prevented the first date's row from ever being pushed to the grid. The guard was removed; rows are now pushed immediately on any date transition including the first.
- Device class picker in the visual editor was broken in recent Home Assistant versions after HA migrated from MWC to MD3 components. Migrated from the deprecated `ha-select` + `mwc-list-item` pair to `ha-selector` with `select` type, matching the same fix applied to the scale picker in v1.0.1.
- Legend rendering: a stray double-quote in the tick element's inline style attribute (`style="left: X%;"">`) caused the closing `>` to be emitted as text content rather than ending the tag, producing a malformed DOM node.
- CSS typo in `.tick-container`: `position: relative:` (colon instead of semicolon) caused the rule to be silently dropped, breaking tick label positioning.
- `key.indexOf('.')` in the editor's root `value-changed` listener was replaced with `key.includes('.')`. The original always evaluated truthy (returning an index, not a boolean), causing all simple keys to be incorrectly treated as dot-notation paths.

### Changed
- Visual editor: card title field moved to the top of the editor (before Mode)
- Visual editor: Show legend toggle added to Card elements section
- Visual editor: min/max range controls refactored into a shared method (was duplicated)
- License simplified to MIT only (Apache 2.0 dual-license text removed)
- Full inline documentation added to all methods in `HeatmapCard` and `HeatmapCardEditor`

## [1.0.2] - 2026-03-31

### Fixed
- Console banner was displaying v1.0.0 instead of the correct version (omitted from v1.0.1 release)
- Updated release workflow action from `softprops/action-gh-release@v1` to `@v2` to resolve Node.js 20 deprecation warning in GitHub Actions

## [1.0.1] - 2026-03-30

### Fixed
- Color scale picker broken in recent Home Assistant versions after HA migrated from MWC to MD3 components; replaced `ha-select` with `ha-selector`

### Changed
- License changed to MIT
- README clarity improvements
- `hacs.json`: added `render_readme: true` so HACS displays the README

## [1.0.0] - 2026-03-03

### Added
- Custom threshold editor in the visual editor - build color scales without editing YAML
  - "Use custom thresholds" toggle on the preset scale picker
  - Scale type selector: Fixed thresholds (absolute) or Auto-range (relative)
  - Fixed mode: per-step color picker and value field, ordered by value
  - Auto-range mode: per-step color picker with optional min/max override
  - Add/remove steps with minimum of 2 enforced
  - "Back to preset scales" link to revert to a built-in scale
- Configurable legend decimal places via `display.decimals` config option
  - Accepts any integer >= 0; uses `toFixed()` for formatting
  - When unset, existing auto-formatting behavior is preserved
- Fahrenheit temperature color scales for all four built-in temperature scales:
  - `indoor temperature f [°F]`
  - `outdoor temperature f [°F]`
  - `outdoor temperature oceanic f [°F]`
  - `wikipedia climate cool2 f [°F]`

### Changed
- Removed esbuild build system; all source modules merged into a single deployable `heatmap-card.js` with no build step required
- Replaced broken `mwc-tab-bar` scale picker UI with a flat `ha-select` dropdown showing all built-in scales with gradient previews
- Replaced `ha-combo-box` elements with `ha-select` throughout the editor for reliable rendering in current HA versions
- Inlined chroma.js, scale data, and device class mappings directly into the card file

### Fixed
- Null values in `min_from`/`max_from` were coercing to 0 in `Math.min`/`Math.max`, skewing auto-scaled range for sensors with data gaps

## Prior Upstream Changes

The following changes were made in the upstream repository before this fork diverged.

### 2024-12-02
- Re-render the heatmap approximately every 10 minutes
- Fix custom scale compatibility with Home Assistant 2024.11
- Add outside temperature scale for oceanic climate
- Add scales for the European Air Quality Index (EAQI)

### 2023-05-21
- Support `state_class: total` entities
- Fix mistakenly included `console.log()` statement
- Check whether editor-selected entity supports long-term statistics

### 2023-05-15
- GUI card editor, additional scales, and numerous improvements

### 2023-03-31
- Improved tooltip display and other minor UI changes

### 2023-03-28
- Fix brittle data processing for `measurement` state class values
- DST (daylight saving time) handling fixes
- Localization fixes
