# Frozen artifact contract

The design phase writes these paths and nothing else. All are relative to the
consuming project root. Names are fixed so the implementation skill can find
them without asking.

## Files
| Path | Content |
| --- | --- |
| `design/tokens.css` | The only token source. `@import "tailwindcss";` plus one `@theme` block with colors, fonts, breakpoints and easing. |
| `design/output.css` | Compiled with `npx @tailwindcss/cli -i design/tokens.css -o design/output.css`. No Play CDN in the artifact. |
| `design/<screen-slug>/index.html` | The designed page. Loads `../output.css`. Component boundaries carry `data-ui` and variant axes. |
| `design/<screen-slug>.manifest.json` | One manifest per screen; the handoff record. |

## HTML markers
```html
<button data-ui="button" data-variant="ghost" data-tone="neutral"
        data-icon="leading" data-label="hidden"
        aria-label="Cerrar" class="bg-transparent text-ink ...">
```
`data-ui` is the component name in kebab-case. Variant axes are optional and
open-ended, but the four shown are the default set. Identity always comes from
these attributes, never from Tailwind classes.

## Manifest shape
```json
{
  "screen": "checkout",
  "html": "design/checkout/index.html",
  "tokens": "design/tokens.css",
  "outputCss": "design/output.css",
  "components": [
    {
      "name": "Button",
      "selector": "[data-ui=\"button\"]",
      "axes": {
        "variant": ["solid", "ghost"],
        "tone": ["brand", "neutral"],
        "icon": ["none", "leading"],
        "label": ["visible", "hidden"]
      },
      "variants": [
        {
          "name": "ghost-icon",
          "selector": "[data-ui=\"button\"][data-variant=\"ghost\"][data-label=\"hidden\"]",
          "axes": { "variant": "ghost", "tone": "neutral", "icon": "leading", "label": "hidden" }
        }
      ],
      "behavior": ["onClick"]
    }
  ],
  "gates": {
    "lint": "pass",
    "inspect": "pass",
    "widths": [1440, 768, 390]
  },
  "imagery": [],
  "sampleContent": []
}
```
`status` is not written here: the implementation skill owns it in
`design/inventory.json`. `behavior` lists what cannot be copied from HTML:
state, handlers and script-driven animation.

## Freeze rule
After the manifest is written the artifact is frozen. `html-react-bridge` reads
it but never edits it. A design correction creates a new version of the
artifact and manifests it explicitly.
