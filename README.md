# Reference Mosaic

A browser-only photo mosaic studio inspired by [Obamify by Spu7Nix](https://github.com/Spu7Nix/obamify). Instead of a fixed target, this adaptation lets you provide a reference photo and steer the mosaic toward its color pattern.
## ONLINE VERSION

[Remorph](https://refmorph-m8c2ut7u.manus.space)

## Use

1. Add a source image and a reference photo by dropping files or choosing them from your device.
2. Adjust reference influence and cell detail.
3. Generate the mosaic and watch the source tiles move into the reference-matched arrangement.
4. Choose Replay to see the tile movement again, compare with the original source, and download a PNG.

The app center-crops both photos to a square and supports JPG, PNG and WebP files up to 20 MB. Image decoding, matching and export happen in the current browser tab; photos are not uploaded or stored by the app. Refreshing the page clears the workspace.

## Development

Requirements: Node.js and pnpm.

```sh
pnpm install
pnpm dev
```

Create a production build with `pnpm build`; Vite writes the static site to `dist/`.

## Inspiration

The project’s transformation concept is inspired by [Spu7Nix/obamify](https://github.com/Spu7Nix/obamify), an MIT-licensed image transformation project. This adaptation uses a newly written browser UI and client-side implementation.
