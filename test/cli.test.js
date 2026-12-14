const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { assertEdgeEndpoints, readGraph, render, runCli } = require("./helpers");

test("SVG export preserves the example layout and accepts custom CSS", t => {
    const css = join(__dirname, "../examples/example-style.css");
    const graph = readGraph("../examples/graph.json");
    const { input, layout, svg } = render(t, graph, "-c", css);

    assert.deepEqual(layout, runCli("-f", input));
    assert.deepEqual(layout, render(t, graph).layout);
    assert.ok(svg.getElementsByTagName("polyline").length + svg.getElementsByTagName("path").length > 0);
    const embeddedCss = svg.getElementsByTagName("style")[0].textContent;
    const stylesheet = readFileSync(css, "utf8");
    assert.equal(embeddedCss.replace(/\s+/g, " ").trim(), stylesheet.replace(/\s+/g, " ").trim());
});

test("SVG edges are rendered with arrowheads", t => {
    const { svg } = render(t, readGraph("../examples/graph.json"));
    const edges = [
        ...svg.getElementsByTagName("polyline"),
        ...svg.getElementsByTagName("path"),
    ].filter(element => element.getAttribute("class") === "edge");
    assert.ok(edges.length > 0, "Expected at least one rendered edge");
    for (const edge of edges) {
        assert.equal(edge.getAttribute("marker-end"), "url(#arrow)");
    }
});

test("an edge can opt out of the arrowhead marker", t => {
    const graph = readGraph("../examples/graph.json");
    graph.edges[0].attributes = { "marker-end": "none" };
    const { svg } = render(t, graph);

    assert.equal(svg.getElementById("e1").getAttribute("marker-end"), "none");
    assert.equal(svg.getElementById("e2").getAttribute("marker-end"), "url(#arrow)");
});

for (const option of ["org.eclipse.elk.json.edgeCoords", "elk.json.edgeCoords", "json.edgeCoords", "edgeCoords"]) {
    test(`nested node edge uses root coordinates with ${option}`, t => {
        const graph = readGraph("fixtures/node-root.json");
        delete graph.layoutOptions["org.eclipse.elk.json.edgeCoords"];
        graph.layoutOptions[option] = "ROOT";
        const { svg } = render(t, graph);

        assertEdgeEndpoints(svg, "e", [[12, 32 + 2 / 3], [28, 32 + 2 / 3]]);
    });
}
