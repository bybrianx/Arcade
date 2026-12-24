# Arcade

A mobile-first catalog of independent HTML games. Game cards open ordinary links in a new tab. The Arcade page handles search, category filters, instructions and a light or dark theme. There is no server-side game logic.

## Add a game

Follow the [game folder guide](games/README.md). Add the game files and a small `game.json` to a folder inside `games/`. The build collects the cards and categories automatically and sorts games by name.

## GitHub Pages

1. Push this project, including `.github/workflows/pages.yml`, to a GitHub repository.
2. Under **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source.
3. Under **Actions → Publish Arcade**, run the workflow on the default branch if the first push has already run.

Subsequent pushes to the default branch rebuild and publish the site. If a game's metadata fails validation, check the workflow log for the folder and field to fix. The previous deployment stays live.

The [GitHub Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) covers repository settings and permissions.

## Preview locally

Use Node.js 24. No packages need installing.

```sh
node scripts/build.mjs
```

Open [dist/index.html](dist/index.html) after building. Rebuild after changing a game folder. The root `index.html` is the empty source template. The build replaces its catalog in the output copy and bundles static files, fonts and published game folders. Edit the sources outside `dist/`.

If an individual game requires HTTP for modules or data requests, serve the `dist/` directory with a local static server.

Run the build tests with `node --test test/build.test.mjs`.

## Fonts

The [Outfit](assets/fonts/outfit.LICENSE) and [Space Grotesk](assets/fonts/space-grotesk.LICENSE) fonts are bundled under the SIL Open Font License.
