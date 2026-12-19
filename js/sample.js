const SAMPLE = `@description A simple sample page demonstrating Markdown Viewer features.
@define coral #ff7f50
@define sky #87ceeb atmosphere
@define amber #ffbf00 warning highlight

# Markdown Viewer

A portable markdown reader with **math**, tables, task lists, spoilers,
and custom color definitions. Open the ⚙️ **Settings** menu to tweak
appearance and rendering.

## Custom colors

Define colors at the top of the file with \`@define\`:

\`\`\`
@define orange #ffaa00 dates
@define coral #ff7f50
\`\`\`

Use them just like built-in colors:

$coral This is coral. $coral

$sky Sky blue, with a description. $sky

$amber Amber warning. $amber

## Standard markdown

- **Bold**, *italic*, ***both***, ~~strikethrough~~, ==highlight==
- [Links](https://example.com "with title") and <https://example.com>
- Inline \`code\` too

1. First item
2. Second item

> A blockquote.

---

## Math

Inline: \\( E = mc^2 \\), $a^2 + b^2 = c^2$, $\\sum_{i=1}^{n} i$.

Display:

\\[
\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}
\\]

$$
\\frac{\\partial}{\\partial t}\\Psi =
\\frac{i\\hbar}{2m}\\nabla^2\\Psi
$$

## Tables

| Language | Year | Paradigm        |
|:---------|-----:|:---------------:|
| C        | 1972 | imperative      |
| Python   | 1991 | multi-paradigm  |
| Rust     | 2010 | systems         |

## Task lists

- [x] Add math
- [x] Add tables
- [x] Add clickable tasks
- [ ] Conquer the world

## Spoilers

The mystery word is ||pineapple|| — click to reveal.
Nested formatting works too: ||**bold** and \`code\` and $e^{i\\pi} = -1$||.

## Nested lists

- Top level
  - Second level
    - Third level
  - Back to second
- Back to top

## Images

![Sample](https://placehold.co/320x60/6bb6ff/white/png?text=Markdown+Viewer "Sample image")

\`\`\`javascript
function greet(name) {
  return \`Hello, \${name}!\`;
}
\`\`\`

$green Thanks for reading! $green`;
