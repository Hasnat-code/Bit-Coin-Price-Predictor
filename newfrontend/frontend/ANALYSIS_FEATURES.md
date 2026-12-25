# Analysis Features

The **Analysis** tab in NeuralQuant presents historical market statistics and technical indicators for the selected cryptocurrency. The page is organized into the following sections.

## Trend Analysis

- Current market regime: **Bull Market**, **Bear Market**, or **Sideways / Consolidation**.
- EMA-20, EMA-50, and EMA-200: exponential moving averages over 20, 50, and 200 daily closing prices.
- Trend strength: the absolute percentage difference between EMA-20 and EMA-50, relative to EMA-50.
- Days in regime: consecutive days the closing price has remained on the same side of EMA-200 as the latest close.

The regime is classified as bullish when the current close and EMA-50 are above EMA-200, bearish when both are below EMA-200, and sideways otherwise.

## All-Time High and Low

- Current closing price.
- Highest and lowest closing prices in the history, with the dates they occurred.
- Percentage change from the all-time high and from the all-time low.

These levels are calculated from the available history in the app, not from an external all-time market record.

## Support and Resistance

- Up to three nearby resistance levels above the current price.
- Up to three nearby support levels below the current price.

Levels are selected from local closing-price peaks and troughs and ordered by distance from the current price.

## Historical Price Zones

A closing-price chart is accompanied by a day-count and percentage breakdown across five zones:

- **ATH Zone** — at or above the 90th percentile of historical closes.
- **High** — from the 75th percentile up to (but not including) the 90th percentile.
- **Normal** — from the 25th percentile up to (but not including) the 75th percentile.
- **Low** — from the 10th percentile up to (but not including) the 25th percentile.
- **ATL Zone** — below the 10th percentile.

The zone labels describe where a close sits in this dataset's historical price distribution; they are not guarantees about future price direction.

## Monthly Performance Heatmap

- A year-by-year table of monthly returns.
- Colors distinguish positive and negative performance, with stronger colors for larger moves.
- Summary statistics show the best month, worst month, average monthly return, and win rate.
- The win rate is the percentage of months with a non-negative return; the summary also reports counts of positive and negative months.

Monthly return compares each month's last available close with the previous month's last available close.

## Volatility Analysis

- A chart of rolling, 30-day annualized volatility.
- Current 30-day volatility, historical average, and highest value in the displayed history.
- A low, moderate, or high label based on how current volatility compares with its historical average.

Volatility is calculated from daily close-to-close returns using a 30-day rolling standard deviation, annualized using 365 days and shown as a percentage.

## Volume Anomalies

- The most recent 30 days where volume was more than **2×** its 30-day average.
- Each row shows the date, closing price, volume ratio, and a directional label.
- The label is **Bullish Surge** if the close rose from the previous day, or **Bearish Dump** otherwise.

If no qualifying days are found, the page displays a “No significant volume anomalies” message.

## Full Historical Record

The table lists records newest first, 50 rows per page. Available filters:

- **Year** — show all years or one selected year.
- **Zone** — show all zones or one of the five price zones.
- **RSI** — show all values, Oversold, Neutral, or Overbought.

Each record displays:

| Column | Meaning |
| --- | --- |
| Date | Date of the daily record |
| Open, High, Low, Close | Daily OHLC prices |
| Zone | Historical price-distribution zone |
| RSI | 14-day Relative Strength Index |
| RSI Signal | Oversold below 30, Overbought above 70, or Neutral from 30 through 70 |
| Trend | Daily trend classification based on close and EMA-20/50/200 |
| 1d %, 7d % | Close-to-close percentage change over one and seven days |
| Volume | Relative volume label: Very High, High, Normal, or Very Low |
| BB Upper, BB Lower | Upper and lower 20-day Bollinger Bands (two standard deviations from the average) |

Some early rows show `—` for indicators that do not yet have enough preceding data to calculate.

## Data and Interpretation Notes

The frontend currently generates a deterministic, simulated daily OHLCV history beginning on **2020-01-01**. It is not a feed of verified historical market data, and the Analysis tab should be treated as a feature demonstration rather than a source for trading decisions. The displayed indicators describe the generated dataset and are not financial advice.

## UI Design and Build Specification

This section describes how the Analysis page should be structured and presented. Keep the existing clean fintech dashboard style and make the design work in both light and dark themes.

### Page Structure

Render the analysis as one vertically scrolling page for the currently selected coin:

1. **Asset heading** — show the coin name, symbol, “Deep Historical Analysis” label, and the covered date range.
2. **Market overview cards** — place Trend Analysis, All-Time High / Low, and Support & Resistance next to each other on wide screens.
3. **Price-zone section** — show the historical close-price chart with a clearly visible five-zone legend, followed by the zone distribution summary.
4. **Monthly performance section** — show the year-by-month return heatmap, then the four summary metrics (best, worst, average, win rate).
5. **Volatility section** — show the rolling volatility chart and the current, historical-average, and all-time-peak summary metrics.
6. **Volume anomalies section** — show the recent anomalies table, or a concise informational empty state if there are none.
7. **Historical records section** — put year, zone, and RSI filters first; put page controls and filtered row count next; show the wide detailed table last.

Use consistent vertical spacing between sections. Keep related summaries close to their chart or table so users can understand the metrics in context.

### Component Appearance

- Use the existing card treatment: themed panel background, subtle border and shadow, rounded corners, and consistent inner padding.
- Give each section a small uppercase muted heading. Give each card a readable title and keep metric labels visually secondary to their values.
- Use the existing theme tokens (`--panel`, `--panel-alt`, `--border`, `--txtw`, `--muted`, `--accent`, `--up`, `--down`, and `--warn`) instead of hard-coding theme colors. This keeps the page legible when the user switches themes.
- Use green for positive/up signals, red for negative/down signals, amber for caution or low-zone states, and the accent color for neutral or selected states. Pair color with text labels; do not rely on color alone.
- Use tabular numerals for prices, percentages, and counts so values align and are easy to compare. Format prices consistently as USD.
- Keep zone names and RSI/trend/volume categories visible as text badges or labels. Include a legend beside the price-zone chart.

### Charts and Tables

- Keep the price-zone chart and volatility chart inside their cards, with readable axes, date labels, and value formatting. Preserve the zone legend even if the chart itself only plots closing price.
- The monthly heatmap should use months as columns and years as rows. Show each month's return with a signed percentage; use a dash for unavailable months and retain a readable positive/negative color scale.
- Tables should have clear column headers, aligned numeric values, subtle row separators, and a hover state that remains readable in both themes.
- The full historical table is intentionally wide. Keep it horizontally scrollable on smaller screens rather than compressing values until they become unreadable.
- Keep the volume-anomaly table focused on date, close, volume ratio, and signal.

### Interaction and Responsive Behavior

- All analysis must follow the currently selected coin. Changing the selected coin should update every chart, summary, anomaly, and record.
- Filters should update the historical-record table immediately. Reset pagination to page 1 whenever a filter changes.
- Display the filtered record count and current page information. Disable Previous on the first page and Next on the last page; do not allow an entered page number outside the valid range.
- On narrow viewports, stack the three market overview cards and summary metric cards vertically. Allow filter controls to wrap or stack, and keep the historical table horizontally scrollable.
- Preserve keyboard operation for selects, page input, and buttons. Associate each filter with a visible label, provide visible focus styles, and use semantic table headers.

### Data and Empty States

- Show a clear “None found” or informational message when a section has no applicable levels or anomalies; do not leave a blank card that looks broken.
- Display a dash for indicators that cannot yet be calculated due to insufficient history.
- Keep the synthetic-data caveat visible in the page or its surrounding product documentation. Do not present simulated history or indicators as live market facts.

### Existing Frontend References

- `src/components/AnalysisTab.jsx` — Analysis page sections, filters, pagination, and displayed fields.
- `src/utils/marketMath.js` — simulated OHLCV history and analysis calculations.
- `src/styles/analysis.css` — Analysis-specific cards, grids, tables, and responsive styles.
- `src/styles/tokens.css` — shared light and dark theme colors.
