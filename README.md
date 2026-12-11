# ELK-CLI
This is a simple wrapper around [elkjs](https://github.com/kieler/elkjs) to enable its usage directly from the commandline. It can be supplied with a graph from a file or directly over standard input. The expected format is the `elkj` format. When passing it directly in the commandline, care must be taken to correctly escape all quotes in the JSON object. The layouted graph is written `elkj` format to standard output.

## Installation
The elk cli tool can be installed using node:
```
> npm install -g @kieler/elk-cli
```
and then run as
```
> elk -f <inputfile>
```

You can also run it directly using npx
```
> npx @kieler/elk-cli -f <inputfile>
```

## Usage

Layout a graph provided in a json file:
```
> elk -f examples/graph.json
```

Layout a graph directly as an argument:
```
> elk -g "{\"id\": \"root\"}"
```

When passing in the graph as a string directly make sure to escape all double quotes that are part of the JSON.

## Generate SVGs
You can automatically generate a simple SVG of the laid out graph using the `-s <output.svg>` option. A css file for styling may be supplied using the `-c <style.css>` file. The examples folder contains an example style file.

## Tests

Run `npm ci` and `npm test` locally. CI runs the same commands on pull
requests and pushes to `main`.

Put new graph inputs in `test/fixtures/` and add a case to an existing suite
or a new `test/*.test.js` file. The helpers in `test/helpers.js` run the CLI,
parse its JSON and SVG output, and check polyline endpoints in absolute SVG
coordinates. For an edge fixture, use the edge ID and the expected first and
last points as `[x, y]` pairs.

Run `npm run test:ports` when working on port rendering. These fixtures
reproduce the current crash on `main`. Once port rendering lands, rename
`test/ports.regression.js` to `test/ports.test.js` so CI runs it by default,
and remove the separate npm script.
