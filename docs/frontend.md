# Design notes · Scheduling workspace

The design goal is to help a planner find a material conflict and leave with a defensible schedule. The interface starts with jobs rather than a script. The supplier connection sits outside the scheduling task.

| Research | Decision | Check |
|---|---|---|
| [Microsoft Dynamics 365 · Visual scheduling](https://learn.microsoft.com/en-us/dynamics365/supply-chain/production-control/visual-scheduling-production) relates jobs, resources and shortages. | Each row represents a machine. Three weekday columns expose the material conflict in the affected shift. A full-shift model avoids implying minute-level precision. | A Friday plate with one weekday of inspection becomes available Monday. |
| [IBM Carbon · Data tables](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines) separates table-wide controls and contextual actions. | Place search and risk filtering above the board. Keep actions for a selected job beside its details. Mobile groups dates by machine. | Search by part, machine, ID or supplier. Filtered jobs cannot be mistaken for empty slots. |
| [Nielsen Norman Group · Usability heuristics](https://media.nngroup.com/media/articles/attachments/Heuristic_Summary1_A4_compressed.pdf) emphasizes visibility, reversibility and error prevention. | Show both proposed dates and deadlines before applying. Confirm resets. Provide undo and local save feedback. | Reload after applying, reset and reverse changes. |
| [GOV.UK · Validation](https://design-system.service.gov.uk/patterns/validation/) describes recovery at the point of error. | Keep form data intact and explain how to fix collisions or invalid dates. | Correct a double booking without typing the part again. |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) covers keyboard interaction, target size, focus and non-color cues. | Use native buttons, modal dialogs, keyboard focus outlines and text beside status icons. | Run npm run a11y with the app running. Check actual keyboard and screen reader workflows before claiming conformance. |
| [web.dev · Interaction to Next Paint](https://web.dev/articles/optimize-inp) recommends looking at interaction latency across device classes. | Recalculate locally, keep supplier requests user-triggered and display a bounded three-day window. | Profile on shop hardware with representative order counts. Local browser checks do not measure field INP. |

## What to validate next

Watch a planner handle an actual shortage with permission. Record time to identify the affected job, missed constraints, abandoned edits and accidental changes. Ask whether the three-shift window, inspection rule and one-machine-per-job assumption fit that shop. No observational study or production performance data is claimed.
