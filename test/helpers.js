const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { DOMParser } = require("@xmldom/xmldom");

function runCli(...args) {
    const result = spawnSync(process.execPath, [join(__dirname, "../bin/index.js"), ...args], {
        encoding: "utf8",
        timeout: 10000,
    });
    if (result.error) {
        throw result.error;
    }
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    return JSON.parse(result.stdout);
}

function render(t, graph, ...args) {
    const directory = mkdtempSync(join(tmpdir(), "elk-cli-test-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));

    const input = join(directory, "graph.json");
    const output = join(directory, "graph.svg");
    writeFileSync(input, JSON.stringify(graph));
    const layout = runCli("-f", input, "-s", output, ...args);
    const svg = new DOMParser().parseFromString(readFileSync(output, "utf8"), "image/svg+xml");
    assert.equal(svg.documentElement.localName, "svg");
    return { input, layout, svg };
}

function readGraph(path) {
    return JSON.parse(readFileSync(join(__dirname, path), "utf8"));
}

function assertEdgeEndpoints(svg, id, expected) {
    const edge = svg.getElementById(id);
    assert.ok(edge, `Missing SVG edge ${id}`);
    assert.equal(edge.localName, "polyline");

    let offsetX = 0;
    let offsetY = 0;
    for (let group = edge.parentNode; group.nodeType === 1; group = group.parentNode) {
        const transform = group.getAttribute("transform");
        if (transform) {
            const translation = /^translate\(([^,]+),\s*([^,)]+)\)$/.exec(transform);
            assert.ok(translation, `Unexpected SVG transform ${transform}`);
            offsetX += Number(translation[1]);
            offsetY += Number(translation[2]);
        }
    }

    const points = edge.getAttribute("points").trim().split(/\s+/);
    assert.ok(points.length >= 2, `Missing endpoints for SVG edge ${id}`);
    const endpoints = [points[0], points.at(-1)].map(point => {
        const [x, y] = point.split(",").map(Number);
        return [x + offsetX, y + offsetY];
    });
    for (const [index, [x, y]] of endpoints.entries()) {
        const [expectedX, expectedY] = expected[index];
        assert.ok(Math.abs(x - expectedX) < 1e-6 && Math.abs(y - expectedY) < 1e-6,
            `Edge ${id} endpoint ${index + 1} was (${x}, ${y}), expected (${expectedX}, ${expectedY})`);
    }
}

module.exports = { assertEdgeEndpoints, readGraph, render, runCli };
