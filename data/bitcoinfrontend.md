bitcoinfrontend
Redesign the complete presentation of my existing Bitcoin (BTC-USD) prediction app in this repository. Implement the changes in the working frontend, run the available checks and inspect the result. Do not stop at a plan, a design description, a mockup or a separate demo page.

The visual target is a light Modern Fintech dashboard with Outfit typography, generous 32px corners, white elevated cards, a single orange gradient KPI, charcoal actions, blue data curves and restrained translucent status pills. The first desktop screen should immediately show Bitcoin, the latest price and change, Predict Tomorrow, Test Metrics, all four summary metrics and the price chart. Keep the historical-data context visible.

If screenshots are attached, they document the CURRENT app and its features. Use this specification for the NEW appearance. Use the actual repository for the complete inventory, data, labels and behavior, including anything outside the screenshots. Every existing feature must remain available at the same point in the workflow. Never copy sample numbers, dates, model outputs or chart points from the screenshots.

1. HARD BOUNDARY — FRONTEND PRESENTATION ONLY

Before editing, inspect the project structure, existing UI entry points, shared components, templates, chart renderer, navigation, styles and current working-tree changes. Identify which files are safe to edit. Record the baseline so you can distinguish your changes from mine. Continue directly with implementation within these limits.

Allowed edits
- Existing frontend styles, presentation components, HTML structure, visual wrappers, icons, responsive layout, typography, chart styling and visual states. Add scoped frontend styles or reusable presentational components if needed.
- In mixed HTML templates, preserve every template expression, loop, condition, form binding, URL, hidden field, ID, data attribute and selector used by scripts. In mixed JS/TS components, restrict edits to markup, classes and rendering styles. Do not move logic into new components.

Forbidden edits
- ZERO edits to any Python file, including Python that renders UI. No edits to backend code, routes, API endpoints, middleware, server settings, databases, datasets, notebooks, preprocessing, feature engineering, training, inference, model selection, model weights, scalers, saved artifacts or evaluation code.
- Do not change frontend business logic, requests, payloads, response mappings, state, handlers, calculations, thresholds, time windows, units, precision, date formats, defaults, storage, routing or side effects. No new fetches, recomputed predictions or simulated results. Keep existing chart interactions and data transforms.
- Do not change dependencies, lockfiles, build configuration, environment files or framework. Use the existing stack and chart library. Do not run training, migrations, data updates or commands that rewrite protected files. Do not reset or overwrite unrelated work.
- If any part of the UI is embedded in Python, style it only through existing external frontend hooks. If no such hook exists, leave that part untouched, finish all other permitted work and identify the limitation in your report. Never edit Python to work around this rule.

Do not add banking features. The reference's balance card becomes the Bitcoin overview, its earnings grid becomes the four BTC metrics, its income graph becomes the price chart, its sidebar becomes BTC details and its activity tables become model results. Do not introduce wallets, credit cards, currency switchers, transfer/request flows, transaction history, invented search filters, fake progress bars, extra predictions, new tabs or decorative buttons. Do not remove existing project controls.

2. VISUAL SPECIFICATION

Centralize these values in shared tokens using the project's existing styling conventions. Use them consistently across Dashboard, Analysis, every other existing screen and dynamically rendered results. The CSS below is a specification you may translate into the existing styling system.

:root {
  --page: #F5F6F8;
  --surface: #FFFFFF;
  --ink: #111827;
  --charcoal: #18181B;
  --primary: #FF6B35;
  --blue: #3B82F6;
  --positive: #10B981;
  --negative: #EF4444;
  --muted: #6B7280;
  --axis: #9CA3AF;
  --line: #E5E7EB;
  --soft: #F3F4F6;
  --row-hover: #F9FAFB;
  --card-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
  --card-radius: 32px;
  --control-radius: 16px;
  --tag-radius: 12px;
  --highlight: linear-gradient(135deg, #F97316 0%, #FB923C 100%);
}

- Load Outfit from Google Fonts, weights 400, 500, 600 and 700, with display=swap through the existing frontend font mechanism. Reuse a local copy if present. Use "Outfit", system-ui, sans-serif throughout, including inputs, buttons, tables, tooltips and chart labels. Respect the existing font/network policy. Never edit server settings to load a font.
- H1 and main BTC price or forecast amount 36px/44px, weight 700. Section and card headings 18px/26px, weight 600. KPI values 30px/36px, weight 700. Body and metric labels 14px/20px, weight 500. Buttons 14px/20px, weight 600. Supporting copy 12px/18px, weight 400 or 500. Table heading 12px/16px, weight 600, uppercase with 0.06em tracking. Chart axes 10px/14px, weight 500, gray-400. Use tabular numerals where supported. Keep exact currency and percentage strings intact.
- Every independent dashboard, prediction, KPI, analysis, chart and table card has a 32px outer radius, including on mobile. White surface, exact card shadow, no heavy outline. Use 1px #E5E7EB dividers or hairlines only where separation is needed. Nested surfaces and controls use 12–16px corners. True pills and circular icons use a full radius. No pure black surfaces, purple/indigo theme remnants, neon glow, heavy glass effects or competing gradients.
- Use #FF6B35 for the active navigation accent, selected states, key icons and progress fills. Use the exact orange-500 to orange-400 gradient only on the first KPI, with white text and a translucent white icon tile. Use #18181B with white text for the primary action. Secondary actions are white with a 2px border and dark text. Use blue for data, emerald for gains and red for declines. Retain neutral, HOLD, bull/bear and other meanings from the app. Use text or symbols alongside color. For small text on pale backgrounds, use a darker accessible shade of the same hue where needed.
- Small status pills use 10–12% tinted backgrounds, 6px dots where appropriate, 6px vertical and 12px horizontal padding. Over colored surfaces use white at 10% with subtle backdrop blur. Use existing icons or accessible inline SVG with consistent 18–20px size and 1.75–2px strokes. Replace broken decorative question marks on action buttons with meaningful chart or forecast icons. Preserve the action names and accessible labels.
- Buttons and selects are at least 44px tall, 16px radius, 18px horizontal padding, 8px icon gap. Use subtle 180ms ease transitions for color, background, shadow and border. Keep visible keyboard focus rings, hover, selected, pressed, pending, disabled, empty and error states. Respect reduced motion. Preserve the existing theme switch, default preference and persistence. Use these light tokens for light mode and preserve readable dark equivalents in the existing dark mode.

3. GRID AND SPACING

Use the following explicit implementation values for dimensions not supplied by the visual reference. Use CSS pixels at 100% browser zoom. Do not scale the page down to mimic zoomed-out screenshots.

- Wide desktop shell: 80px left rail, 48px icon targets, 64px header, compact ticker and tabs below. Align the breadcrumb, ticker, tabs and first card to the same content edge. Keep existing navigation items, order, destinations, active states and theme controls. Avoid stacked oversized header bands.
- Main area: 32px left/right margins, 24px top spacing, 40px bottom spacing. Use all available content width. Use a 12-column grid with repeat(12, minmax(0, 1fr)), 24px horizontal and vertical gaps, 32px primary card padding, 20px compact KPI padding, 16px between nested items, 8px between related labels and values. Use border-box sizing and min-width: 0 on grid children.
- At usable content widths of 1600px and above, use the reference's top row in this exact order: Bitcoin overview spans 4 columns, the 2×2 metrics group spans 3, the chart spans 5. Align outer edges and stretch to a common row height. Use a 16px gap inside the KPI grid. The group has no extra outer white card. Let content determine height. If long real values cannot fit, switch to the next arrangement before clipping.
- At 1000–1599px of usable content width, use overview 4 and metrics group 8, then chart 8 and BTC details 4. Use four metrics across only if all complete values and labels fit comfortably, otherwise keep 2×2. Keep prediction results and metrics tables full width below this arrangement.
- At 700–999px of usable width, use 24px page gutters, 16px grid gaps, 24px card padding, overview and chart full width, metrics 2×2, remaining cards stacked or paired where legible.
- Below 700px, use 16px gutters, 16px gaps and 20px primary card padding. Use one main column, compact KPI padding and two KPI columns only while every value fits, otherwise stack them. Wrap action buttons and range controls, preserve navigation access and keep tables scrollable inside their own rounded containers. Never hide columns, truncate prices or introduce horizontal page scrolling. Preserve all features at 360px.

4. DASHBOARD — APPLY THE DESIGN TO THE EXISTING CONTENT

Shell
Keep the existing logo, left icon navigation, Overview / Bitcoin or Overview / Analysis breadcrumb, Historical data badge, theme controls, BTC-USD ticker with its price and change, and Dashboard / Analysis tabs. Style the selected tab with a soft orange background, charcoal label and orange icon. Retain all other existing navigation destinations. Do not present historical prices as live quotes.

Top row
A. Bitcoin overview. Use the existing BTC emblem, Bitcoin name, ticker, rank, model subtitle, price and change. Give the price visual priority. Keep Predict Tomorrow as the charcoal action and Test Metrics as the white bordered action. Place both beside each other when space allows. Preserve their handlers, loading behavior, result targets and scroll anchors. Do not add a currency menu or wallet section.
B. Metrics. Top left is Latest Close with the orange gradient, date and change. Top right is 24h Change with previous close. Bottom left is 7d Change with the 30d trend. Bottom right is RSI (14-Period) with its existing signal. Preserve all secondary text, values and signs. The three white cards use muted icons in softly rounded tiles.
C. BTC-USD chart. Preserve its Bitcoin heading, price, 24h change, volume if present and the complete 1M, 3M, 6M, 1Y, 2Y, ALL range selector. Retain the current default, selected state and existing behavior. Allow the range selector to wrap below the title. Give the plot a usable height of at least 260px on desktop.

Below the top row
- On wide desktops place Details BTC-USD in a 4-column sidebar and the existing prediction and evaluation content in an 8-column main area. Keep the detail panel compact with aligned key/value rows. Include coin name, latest close, symbol, 24h and 7d changes, RSI signal and value, market trend, dataset high and low, plus every other existing field. When the results are absent, let the visible content use the available width. Never render a blank placeholder column.
- Preserve exactly when predictions and test metrics appear. Style the prediction result with a restrained blue-tinted inset, selected model name, as-of date, predicted next close, signed change and reference price. Below it use three aligned inset tiles for Reliability, Effective 21d volatility and Model dispersion. Stack them on narrow screens. Keep the current selected model dynamic.
- Preserve Cross-model comparison with Model, Next close and Change. Keep every existing row and ordering, including Ridge, Random Forest, XGBoost, SVR, LSTM and Ensemble wherever supplied. Preserve Held-out Test Metrics, its explanatory text, Model, MAE ($), RMSE ($), MAPE (%) and Direction (%), all baseline and ensemble variants, and all additional rows or columns from the app. Never hardcode a model list or rank models differently.
- Tables use white 32px cards, 16px horizontal and 14px vertical cell padding, muted uppercase headers, fine row dividers, left-aligned labels and right-aligned tabular numbers. Hover background #F9FAFB. Keep semantic table headers and all existing interactions. Do not add checkboxes, filters or row menus from the banking example.

5. ANALYSIS — REDESIGN THE ENTIRE SCROLLABLE VIEW

- Keep Analyze Dataset, its dataset selector, existing options and submission behavior. Use one full-width action card with the heading on the left and labelled controls on the right. Stack on mobile. Keep Analysis & Features as the existing disclosure with its current open/closed behavior and content.
- Preserve the Bitcoin (BTC-USD) Deep Historical Analysis title, explanatory text, date scope and all section labels. Use consistent section spacing instead of excessive blank strips.
- Use three equal 4-column cards for Trend Analysis, All-Time High / Low and Support & Resistance. Keep the market regime, EMA-20/50/200, strength, days in regime, current price, highs, lows, dates, distances, all support and resistance levels and any extra fields. Use compact tinted chips for levels, red for resistance and emerald for support.
- Keep Historical Price Zones full width with its real timeline and all five categories. Use consistent category colors in the legend, chart annotations and Zone Distribution Summary. Use emerald for ATH Zone, blue for High, charcoal for Normal, orange for Low and red for ATL Zone. Preserve all day counts and percentages.
- Keep the complete Monthly Returns heatmap, year labels, Jan–Dec columns, signed percentages, existing bins, missing-value handling, legend and tooltips. Style the cells with soft semantic tints and rounded corners. Preserve the distinction between a missing return and zero. The table may scroll locally on narrow screens.
- Keep Monthly Statistics Summary with Best Month, Worst Month, Avg Monthly and Win Rate, including dates, supporting text and counts. Use four aligned tiles, then two and one as space decreases. Keep the 30-day rolling annualised volatility chart and all subsequent analysis sections, including those outside the screenshots. Apply the same styling to all existing dialogs, popovers, tooltips, menus and feedback states.

6. CHART AND PROGRESS DETAILS

Use the current renderer. Style each time-series chart using the existing visualization options or SVG attributes. Never replace a working interactive chart with static art.

- Actual price or primary series: solid #3B82F6, 2.5px stroke, rounded caps and joins, subtle blue area fade where an area already exists. Existing forecast or secondary comparison series: #18181B, 2.5px stroke, dash pattern 4 2. Preserve the exact boundary between observed and predicted data. Never fabricate a second series or change the meaning of an existing legend.
- Use exactly five subtle horizontal grid lines for standard line charts and no distracting vertical grid. Keep actual date and price or percentage scales, existing data gaps, range behavior, hover values, crosshair, tooltip precision, zoom, volume and annotations. Do not impose example months or a fixed 10k–50k range.
- Use shape-preserving monotone cubic Bézier interpolation through real samples where supported. Prevent overshoot, invented highs/lows and interpolation across missing data. If that cannot be guaranteed, retain the current geometry. Keep all data points. For custom normalized SVG use viewBox="0 0 100 100" with preserveAspectRatio="none", cubic C paths and non-scaling strokes when compatible. Keep circles and labels in screen pixels to avoid distortion.
- Use 10px circular markers with a 2px white border and subtle shadow at sparse data vertices. For dense historical series, show markers at meaningful intervals, active hover and the latest or forecast endpoint. Never obscure the data with hundreds of dots. Do not drop samples to reduce marker density.
- Apply the following exact class to the fill of every existing progress bar. Track height 16px, full radius, background #F3F4F6 and overflow hidden. Fill #FF6B35, full radius, width bound to the existing real value. Do not invent progress metrics.

.progress-stripe {
  background-image: linear-gradient(45deg, rgba(255,255,255,.15) 25%, transparent 25%, transparent 50%, rgba(255,255,255,.15) 50%, rgba(255,255,255,.15) 75%, transparent 75%, transparent);
  background-size: 1rem 1rem;
}

7. VERIFY BEFORE FINISHING

- Run available frontend-only build, lint and UI checks that stay within scope. When a browser is available, inspect both pages at 1920×1080, 1440×900, 1024×768, 768×1024 and 390×844, plus 360px width. Inspect the full scroll length, open results and expanded panels. Check computed Outfit font, 32px radii, exact shadow, 2px secondary borders, spacing, chart lines and consistent alignment. Fix overflow, clipped values, overlapping controls, stale purple styling, inaccessible focus states and new console errors.
- Compare before and after using the same available data. Verify all navigation, chart ranges, tooltips, theme switching, Predict Tomorrow, Test Metrics, dataset selection, Analyze Dataset, disclosures and remaining controls through safe existing test or local preview flows. Confirm identical inputs, outputs, precision, model rows, request methods, paths and payloads. Never trigger retraining, data writes or changes to protected files for verification.
- Review the complete diff and untracked files against the starting state. Confirm every change you made is presentational. Check that you changed zero Python, server, model, data, dependency or configuration files and zero business logic. Keep my pre-existing edits intact.
- Finish with a concise report listing the frontend files you changed, what you visually verified, what behavior you tested, any checks you could not run and any limitations caused by the Python boundary. Provide before/after screenshots if the environment supports them. Do not claim pixel-perfect matching or passing checks without evidence.

Implement this now in the existing application. Preserve functionality and the protected-file boundary even if a styling detail cannot be achieved safely.