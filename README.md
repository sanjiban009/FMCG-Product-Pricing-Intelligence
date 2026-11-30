# FMCG Product Pricing Intelligence

Explore price realisation, promotion pressure and gross margin across an Indian FMCG portfolio. The dataset is synthetic and intended for demonstration.

## Open the dashboard

Open `index.html` in a desktop browser. The application runs offline. For GitHub Pages, place the project files at the repository root and publish from the root of your chosen branch.

## Financial-year coverage

| Financial year | Period |
| --- | --- |
| FY 2022–23 | Apr 2022–Mar 2023 |
| FY 2023–24 | Apr 2023–Mar 2024 |
| FY 2024–25 | Apr 2024–Mar 2025 |
| FY 2025–26 | Apr 2025–Mar 2026 |

The default view uses April–November for each year. Change **FYTD through** to move the shared comparison cutoff. Select March for full-year results. The early FY has no preceding year in the dataset, so its YoY fields are unavailable.

## Explore the dashboard

Use the left sidebar to switch views and narrow the pricing review.

- **Executive overview** opens with a filter-aware pricing brief covering results, pricing signals and the first action to review. It also shows five weighted or aggregate metrics, same-window FY comparisons, and month-by-month results.
- **Pricing actions** recomputes the action queue from the current selection. Each flagged SKU shows the trigger, evidence, a next action and a proposed owner.
- **SKU performance** shows weighted unit economics and exports the filtered results to CSV.
- **About the project** describes the audience, dataset and decision rules.

## Data and rules

The 11,520 records cover 20 SKUs, four regions, three channels and 48 fiscal months. The Excel workbook and CSV in `data/` contain the same facts embedded in the dashboard. These are separate source files for analysis. The HTML reads `data/pricing-data.js`.

- Net sales = units × (invoice price − promotion per unit), aggregated across fact rows.
- Gross profit = net sales − units × COGS. Gross margin = gross profit ÷ net sales.
- Promotion rate = promotion value ÷ gross invoice value. Unit values are weighted by units. MRP includes GST. Invoice, promotion and COGS values exclude GST.
- The action queue uses the first matching rule in this order: gross margin below 12%, unit cost growth exceeding net price growth by over 3 percentage points, promotion rate above 13% with declining margin (or no prior-year comparison), and units down more than 5% year over year. Trigger thresholds are illustrative business assumptions.
- Sales attached to flagged SKUs represent their net sales in the filtered period. The margin-floor price equation holds current weighted unit cost constant.

## Screenshots

<img width="1440" height="1080" alt="04-about-the-project" src="https://github.com/user-attachments/assets/a48f79b0-70d3-49cf-b2e1-b6ec0c8f0189" />
<img width="1440" height="1632" alt="03-sku-performance" src="https://github.com/user-attachments/assets/b51ad84f-0b67-461a-a2b0-7c4e38c023b4" />
<img width="1440" height="1440" alt="02-pricing-actions" src="https://github.com/user-attachments/assets/10c49e2b-42da-4a5f-8e1f-5b19748537df" />
<img width="1440" height="1080" alt="01-executive-overview" src="https://github.com/user-attachments/assets/b2e616a3-9709-43c5-b1c9-8e077855ea5c" />



