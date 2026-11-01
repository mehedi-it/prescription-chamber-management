---
name: Clinical Intelligence System
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#3d4947'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#6d7a77'
  outline-variant: '#bcc9c6'
  surface-tint: '#006a61'
  primary: '#00685f'
  on-primary: '#ffffff'
  primary-container: '#008378'
  on-primary-container: '#f4fffc'
  inverse-primary: '#6bd8cb'
  secondary: '#545f73'
  on-secondary: '#ffffff'
  secondary-container: '#d5e0f8'
  on-secondary-container: '#586377'
  tertiary: '#924628'
  on-tertiary: '#ffffff'
  tertiary-container: '#b05e3d'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#89f5e7'
  primary-fixed-dim: '#6bd8cb'
  on-primary-fixed: '#00201d'
  on-primary-fixed-variant: '#005049'
  secondary-fixed: '#d8e3fb'
  secondary-fixed-dim: '#bcc7de'
  on-secondary-fixed: '#111c2d'
  on-secondary-fixed-variant: '#3c475a'
  tertiary-fixed: '#ffdbce'
  tertiary-fixed-dim: '#ffb59a'
  on-tertiary-fixed: '#370e00'
  on-tertiary-fixed-variant: '#773215'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  headline-lg:
    fontFamily: Inter, Noto Serif Bengali
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
  headline-md:
    fontFamily: Inter, Noto Serif Bengali
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Inter, Noto Serif Bengali
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter, Hind Siliguri
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter, Hind Siliguri
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter, Hind Siliguri
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-md:
    fontFamily: Inter, Hind Siliguri
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter, Hind Siliguri
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system establishes a clinical, authoritative, and patient-centric digital environment tailored for healthcare professionals and patients alike. The target audience includes physicians, nurses, administrators, and patients requiring clear, error-free data presentation. 

The emotional response must be one of calm assurance, precision, and absolute trust. 

We utilize a Corporate / Modern style with severe attention to functional minimalism. High-contrast textual hierarchies, rigorous alignment, and zero superfluous ornamentation ensure that critical health data remains instantly legible under high-pressure clinical workflows.

## Colors

The color palette centers on Medical Teal (`#0D9488`) for primary actions, interactive states, and focal points, representing healing, accuracy, and modernity. Slate Blue (`#1E293B`) anchors headers, primary text, and structural elements with institutional gravity. The background employs a pristine Light Gray (`#F8FAFC`) to reduce eye strain during prolonged charting sessions while maintaining crisp contrast for clinical telemetry and diagnostic reports.

## Typography

The typography system relies on **Inter** for clean, utilitarian English rendering, paired with **Noto Serif Bengali** for authoritative headlines and **Hind Siliguri** for readable body text in Bengali localization. 

Maintain strict line heights to ensure multi-language text blocks align cleanly within dense data tables and patient charts. For viewports under 768px, scale down `headline-lg` to 24px to prevent wrapping anomalies.

## Layout & Spacing

A structured 12-column fluid grid system governs the layout, utilizing 24px gutters and 32px outer canvas margins on desktop viewports. This provides ample breathing room for complex dashboards while aligning tabular medical records.

On tablet viewports, collapse to an 8-column grid with 16px gutters. On mobile viewports, transition to a single-column stacked layout with 16px outer margins, ensuring touch targets remain accessible and critical vitals scale to full width.

## Elevation & Depth

Visual hierarchy relies on a hybrid approach of **tonal layers** and **low-contrast outlines**. 

Avoid heavy drop shadows which can introduce visual clutter in clinical interfaces. Instead, differentiate containers using pure white surfaces (`#FFFFFF`) layered over the Light Gray background (`#F8FAFC`), bound by subtle 1-pixel borders (`#E2E8F0`). Interactive states utilize clean tonal elevation, shifting background shades rather than relying on Z-axis movement.

## Shapes

The design system employs a **Soft** shape language (`0.25rem` base border radius for inputs and buttons, scaling to `0.5rem` for cards and modals). 

This restrained corner rounding avoids the overly casual feel of pill shapes while eliminating harsh 0px square edges that can appear aggressive in patient care environments. Maintain strict rectangular containers for high-density data grids to maximize scannability.

## Components

- **Buttons:** Primary actions utilize Medical Teal backgrounds with white text and 4px border-radius. Secondary actions feature Slate Blue ghost styles with subtle border outlines. Ensure all touch targets meet a minimum height of 44px.
- **Input Fields:** Accessible form inputs feature high-contrast borders, clear floating or external labels in `label-md`, and distinct error states marked by high-contrast red indicators and explicit helper text below the field.
- **Status Badges:** Sharp, rectangular status indicators with crisp borders for tracking patient triage levels, lab results, and appointment states (e.g., Stable, Critical, Pending).
- **Cards:** Clinical summary cards utilize white surfaces on light gray backgrounds, structured with a clear header region for patient metadata and a structured grid for vitals or diagnostic histories.
- **Lists & Tables:** High-density tabular data displays featuring alternating row tints, sticky headers for long diagnostic logs, and inline sorting controls.
- **Checkboxes & Radios:** High-contrast selection controls with generous hit areas designed for rapid charting on touch-enabled workstations or mobile tablets.