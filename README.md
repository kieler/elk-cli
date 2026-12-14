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

## Release to npm

Set up a GitHub Actions trusted publisher for `@kieler/elk-cli` in npm using
organization `kieler`, repository `elk-cli`, and workflow filename
`publish.yml`. The workflow uses OIDC and needs no npm token secret.

Commit the new version in both `package.json` and `package-lock.json`. Then
publish a GitHub release from that commit with the tag `v<version>`. The
workflow tests and packs that commit, verifies the tarball checksum, and
publishes the tarball to npm. GitHub prereleases use the npm `next` tag.
