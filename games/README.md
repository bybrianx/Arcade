# Add a game

Put the finished browser files in a folder here. Each folder with a `game.json` gets one card.

```text
games/my-game/
  game.json
  index.html
  ... any CSS, scripts and images the game uses
```

For example, save this as `games/my-game/game.json` and replace the sample text.

```json
{
  "name": "My Game",
  "description": "A short, one-line description",
  "categories": ["Puzzle", "Speed"],
  "icon": "puzzle",
  "color": "mint",
  "instructions": "Describe the controls and the goal.\nExplain how to finish a round."
}
```

Only `name` and `description` are required. Write the file as UTF-8 JSON.

- `categories` creates filters automatically. Use consistent spelling and capitalization.
- `instructions` enables the question mark button. Use plain text with `\n` for line breaks.
- `color` chooses a pair of light and dark shades. Choose `mint`, `pink`, `amber`, `violet` or `blue`. Arcade picks a color if you omit this.
- `icon` defaults to `controller`. Also available are `map`, `cards`, `bolt`, `letters`, `globe`, `puzzle` and `target`. You can use a local image such as `images/icon.svg` instead. SVG, PNG, JPEG, WebP and AVIF are supported.
- `entry` defaults to `index.html`. Set it to another HTML file in the folder if needed, such as `play.html` or `web/index.html`.

Use relative paths and match filename capitalization. The game runs in a new tab with its own HTML, styles and scripts. No Arcade API or score reporting is needed.

Push the folder to the default branch to update the site. Leave out `game.json` while a game is a draft. All ordinary files inside a published game folder are public. Keep source secrets and private files elsewhere.
