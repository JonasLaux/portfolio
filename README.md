# Portfolio

My personal site: five short sections, and up to 100,000 dots that turn into whatever you are reading about.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="screenshots/dark.webp">
  <img src="screenshots/light.webp" alt="The first section: a sentence on the left, a portrait made of dots on the right">
</picture>

It is written in [Blood](https://github.com/anomalyco/blood), a language I'm learning. Blood writes the HTML, and it also draws and moves the dots in the browser, compiled to WebAssembly. A small JavaScript file passes in the mouse and scroll position and puts the dots on the screen.

## Where things are

| File | What it does |
|---|---|
| `content.blood` | The words and links |
| `main.blood` | Turns them into a page |
| `pictures.blood`, `ink.blood` | The pictures, and the shapes they are made of |
| `photo.blood` | Turns a photo into dots |
| `sheet.blood` | Moves every dot, 60 times a second |
| `browser.blood`, `public/dots.js` | Where Blood and the browser meet |

## Run it

You need [Blood](https://blood-lang.org) and `wasm-ld`, which comes with LLVM's `lld` or with Rust.

```sh
./build.sh
python3 -m http.server -d dist
```

Then open http://localhost:8000. `blood test` runs the tests.

## License

The code is [MIT](LICENSE). My photo and the words are not. The font is [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk), under the SIL Open Font License.
