# Lightweight valuation comparison

GPT-5.4 Mini is available in the authenticated workspace catalog and is not deprecated. It was tested against GPT-6 Astra on three real collection cards, without writing card values or valuation history. After reviewing the differences, the owner approved switching text-only valuations to Mini. `estimateValue` now delegates to `src/lib/valuation.server.ts`; photo identification remains on Astra.

| Card | Astra estimate | Mini estimate | Difference |
| --- | ---: | ---: | ---: |
| 2022 Micah Parsons Select Draft Picks Field Level Pink Prizm #176 | $3 | $8 | +$5 / +166.7% |
| 1981 Joe Montana Topps #216 | $200 | $175 | −$25 / −12.5% |
| 2023–24 Victor Wembanyama Phoenix Paragon #13 | $20 | $15 | −$5 / −25.0% |

All three Mini responses parsed and included condition/variant assumptions. Mini's Parsons note called the card an insert, whereas the baseline explicitly assumed a standard non-numbered Pink Prizm. This classification wording and value disagreement warrant review.

The Parsons baseline reused a December 10 text-only call. Montana and Wembanyama had freshly paired calls with identical text prompts and structured-output format. Mini uses a strict two-field JSON schema and validates nonnegative numeric values or null and a nonempty note. No automatic fallback to a second model was added.

## Measured usage

- Three Mini calls: 0.008187 request-level credits total.
- Three Astra baselines: 0.08232 credits total (including the historical call).
- Sample reduction: 90.1%; this is request usage, not a measured bill reduction.
- Mean gateway duration: Mini 1.135 seconds; Astra 3.395 seconds, approximately 66.6% faster.
- Exactly five new calls consumed 0.073827 credits in total; one historical result was reused.

## Limits and decision

These are comparisons between AI estimates, not accuracy checks against verified sold prices. The sample contains three raw cards across football and basketball, no graded card, and only one result per model per card. The historical baseline differs in date and response format. Price disagreement does not establish which model is correct.

Decision: the owner accepted the sample differences for lower usage and faster estimates and approved the Mini switch. No further paid comparisons are needed for this rollout. Existing saved values are not automatically refreshed; the published site needs a new publish to receive the change.

## Request references

- Historical Parsons: `01a25fce-4147-7865-8810-10c676e74361`
- Mini Parsons: `01a26bda-cb36-7c26-9434-2c136508325d`
- Astra Montana: `01a26bda-cfa7-7244-884d-0247fcac6373`
- Mini Montana: `01a26bda-dc47-74fd-8f6e-bb2d7fe363d4`
- Astra Wembanyama: `01a26bda-e0fa-70bf-a42d-cb4bdcf9dd20`
- Mini Wembanyama: `01a26bda-f2f3-7d97-b39f-8c6d5c59ffd4`