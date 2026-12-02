# Design system

## Product direction

A refined, editorial management workspace with a restrained theatrical character. The visual language uses midnight charcoal, warm neutral surfaces and stage gold as an accent. Avoid generic template styling, excessive gradients and decorative dashboard metrics.

## Tokens

CSS custom properties define surface, text, muted text, border, gold accent, navigation and semantic status colors. Components consume tokens rather than scattering arbitrary values.

## Typography

DM Sans is used for Latin UI and Noto Sans Arabic for Arabic UI. System fallbacks remain in place if external font loading is unavailable.

## Components

The foundation includes a brand lockup, sidebar navigation, topbar controls, role status, buttons, inputs, form feedback, content cards and profile preference fields. Preserve focus visibility, disabled states and semantic HTML.

## Themes and responsive behavior

Light, dark and system preferences use root CSS custom properties. The desktop sidebar becomes compact navigation on smaller screens. Cards collapse to one column and authentication becomes a single-column layout on mobile.

## Accessibility

Use semantic landmarks, labels, keyboard-accessible controls, visible focus, sufficient contrast and reduced-motion support. Color is never the only status indicator.
