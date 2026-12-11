const assert = require("node:assert/strict");
const test = require("node:test");
const { assertEdgeEndpoints, readGraph, render, runCli } = require("./helpers");

const cases = [
    { fixture: "ports", endpoints: [[56, 27], [76, 27]] },
    { fixture: "across-compounds", endpoints: [[68, 39], [122, 39]] },
    { fixture: "into-compound", endpoints: [[12, 39], [28, 39]] },
];

for (const { fixture, endpoints } of cases) {
    test(`port edge renders correctly in ${fixture}`, {
        todo: "Port rendering fix pending in PR #7",
    }, t => {
        const { input, layout, svg } = render(t, readGraph(`fixtures/${fixture}.json`));
        assert.deepEqual(layout, runCli("-f", input));
        assertEdgeEndpoints(svg, "e", endpoints);
    });
}
