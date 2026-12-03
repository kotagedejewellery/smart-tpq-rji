# RJI Smart TPQ - Design system

## Direction and users

Operate: admin and teachers enter and review learning records; guardians read linked student information. Read: printable reports. The approved direction is a calm, warm educational workspace with emerald identity, restrained gold, clear priorities, and legible data. Keep the full-width responsive workspace, existing navigation and permissions. Source: user-approved elevation proposal, 3 December 2026, and existing RJI assets.

## Shared tokens

`app/src/ui-system.css` owns operational tokens and presentation: emerald `#075b3e`, deep `#063f2f`, ink `#17392c`, muted `#496253`, canvas `#f3f5f0`, white content, soft green `#edf3ed`, warm accent `#f5efd9`. Control boundary `#7c9485`; focus `#936b16`. Controls use 10px radii, content panels 14px, dialogs 16px. Shadows belong to floating dialogs and report actions, not every card. Use existing system typography for forms and tables, 14-16px text and 25-32px page titles. No new font or component dependency.

## Components and semantics

- Content panels: clear heading, optional description, related controls together. Filter toolbars use a soft tinted surface. Avoid decorative nested cards.
- Buttons: primary emerald, secondary outlined, destructive confirmation red; preserve explicit action labels. Disabled controls retain legible text.
- Fields: persistent labels, 44px minimum touch height, visible border, focus outline and distinct error/read-only/pending presentation. Never communicate errors only by color.
- Report statuses: draft neutral, submitted blue, returned amber, approved green. Always retain the state label.
- Tables: subdued header surface, readable tabular numbers, horizontal scrolling where required, hover/focus-within row feedback. Hover does not imply that an entire row is clickable.
- Reports: group component scores by their snapshot group into three sections; keep historical labels and numeric controls. Summary average/grade is visually distinct. Actions precede the score fields and stick below the header on usable-height screens, and return to normal flow below 520px viewport height. Preserve print styles and pagination.
- Brand: official unmodified transparent assets; the sidebar emblem has a pale gold surround for contrast, never a white plate. Login stays a full-height split layout with shared controls and focus tokens.
- Motion: 150ms color/border transitions; respect reduced motion. Keep layout stable.

## Verification

Desktop/mobile 320-1920px, short viewport and 200% zoom, all admin/guru/wali routes, keyboard focus/dialog trap, input validation and disabled states. Text contrast target 4.5:1, large text/control boundary 3:1. Re-run existing login and dashboard/workspace CDP suites after shared styling changes; print remains covered by PDF regression.
