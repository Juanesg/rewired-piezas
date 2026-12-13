# Piezas

[Español](README.md)

**One message, every network.** Write once, add your brand and download ready-to-post graphics in 10 formats. Free, open source and on your own computer.

![Graphics for three fictional brands in several formats](docs/imagenes/muestra.png)

## What it does

- Adapts one message to Instagram, LinkedIn, X, YouTube, WhatsApp and slides. It does not stretch the image: it recomposes the layout.
- Includes three templates: announcement, product and event.
- Uses your logo, your colors and one of three typeface pairings.
- Lets you pick the most important part of a photo so it is not cut off.
- Warns you when text does not fit, is hard to read, or the photo is too small.
- Downloads everything as a ZIP.
- Works in Spanish and English.

![The app with a fictional brand](docs/imagenes/app-en.png)

## Install

You need [Node.js](https://nodejs.org) 22.18 or later.

1. Download the project with **Code → Download ZIP** and unzip it. Or clone it:

   ```bash
   git clone https://github.com/Juanesg/rewired-piezas.git
   ```

2. Open a terminal in that folder and install:

   ```bash
   npm ci
   ```

3. Start the app:

   ```bash
   npm start
   ```

It opens in your browser. To close it, press `Ctrl+C` in the terminal.

## Privacy

- Your text, logo and photos never leave your computer.
- There are no accounts, API keys, analytics or AI calls.
- Your brand is saved in the `.rewired-piezas` folder in your home directory. Photos are not saved.
- The app only accepts connections from your own machine.

See the [security policy](SECURITY.md) for details.

## Current limits

- It does not post to social networks: you download and post.
- SVG logos and custom fonts are not supported.
- The bundled fonts cover the Latin alphabet, not emoji or other scripts.

## What is next

- More templates.
- Optional AI text suggestions, using each person's own key.
- Modules to qualify and follow up with leads.

## Contribute

Ideas, bug reports and new templates are welcome. Start with the [contributing guide](CONTRIBUTING.md), in Spanish and English.

## License

[MIT](LICENSE). Libraries and fonts have their own licenses: see the [third-party notices](AVISOS.md).

Made by [rewi.ai](https://rewi.ai).
