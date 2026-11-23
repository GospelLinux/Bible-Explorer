# Bible Explorer visual theme and asset pack

The artwork and selected icons are integrated into the app and stored locally so the interface remains usable offline. The bookmark icon remains reserved for a future feature.

## Direction

Keep the current quiet, study-focused look: forest green, warm ivory, and restrained gold. The image of an open book and connected points echoes the app's passage relationships without implying that any connection is a definitive interpretation. Keep scripture and controls legible and visually primary.

## Assets

| Asset | Intended use |
| --- | --- |
| `assets/theme/bible-connections-hero.png` | Decorative introductory artwork, welcome screen, or About panel. Original AI-generated landscape illustration; its page markings are decorative, not Bible text. |
| `assets/theme/icons/book.svg` | Reading or Bible selection. |
| `assets/theme/app-icon.svg` | Browser favicon and Windows icon source, derived from the book icon. |
| `assets/theme/icons/connections.svg` | Explore cross-references. |
| `assets/theme/icons/search.svg` | Search action. |
| `assets/theme/icons/lineage.svg` | Lineage view. |
| `assets/theme/icons/timeline.svg` | Bible timeline view. |
| `assets/theme/icons/bookmark.svg` | A future saved-passage feature, if implemented; do not present it as functional until then. |

The icons are original, hand-authored SVGs with a 24 × 24 viewBox, 1.6-unit strokes and `currentColor`. Inline the SVG markup to inherit CSS text color; SVGs used through `<img>` do not inherit the surrounding element's `color`. Keep controls labeled in English and Spanish and treat adjacent icons as decorative (`aria-hidden="true"`). For icon-only buttons, provide a translated accessible name. The Windows application icon adapts the book symbol on the project’s green and gold palette.

## Suggested palette

These values come from the existing `style.css` and should remain the starting point; test any new combinations for contrast before use.

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#f4f4ef` | `#101c19` |
| Surface | `#ffffff` | `#1a2c26` |
| Main text | `#173e36` | `#e8f1e7` |
| Muted text | `#687e72` | `#a6bdb0` |
| Accent | `#a27535` | `#e4bd79` |
| Graph background | `#143b34` | `#0b211c` |

Use existing theme variables instead of hard-coding colors. Gold is best used sparingly for accents; verify its contrast when used for text. Maintain visible keyboard focus, responsive layouts, reduced-motion support, and readable text at zoom. Do not place essential text over a busy area of the artwork. If the artwork is purely decorative, use an empty alt attribute; if it conveys unique information, provide a localized description.

## Integration notes

1. Preview the hero in the intro or About panel at several viewport widths; crop with `object-fit: cover` and preserve the central book. Provide a plain-color fallback. Consider a smaller optimized derivative after checking visual quality and load time.
2. Replace selected existing symbols with inline icons in `index.html` only where they improve recognition. Preserve existing button labels, focus behavior, and translations in `app.js`.
3. Check both system/light/dark settings, English and Spanish labels, narrow screens, keyboard navigation, and offline operation. Keep verse text and graph labels as real text, not baked into images.
4. The packaged app includes the artwork and app-icon source; the inline interface icons are embedded in `index.html`. Keep the explicit package and server allowlists in sync when adding assets.

## Provenance and generation

The hero was generated for this project with the built-in image generation tool. Prompt: “Wide decorative hero illustration for Bible Explorer, an offline Bible study and cross-reference app. An open, unlettered Bible with delicate fine golden arcs connecting a few small points above its pages, suggesting connections between passages. Quiet editorial illustration, refined ink and subtle paper texture, deep forest green, muted antique gold, warm ivory, soft directional light. Wide landscape composition with generous quiet negative space. No people, no interface, no readable text, no letters, no logos, no watermark.” The SVG icons were authored for this pack; no third-party icon library or web image was copied. Review the visual direction and assets before using them as final branding.
