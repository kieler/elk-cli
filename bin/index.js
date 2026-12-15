#!/usr/bin/env node
/*******************************************************************************
 * Copyright (c) 2024 Kiel University and others.
 * 
 * This program and the accompanying materials are made 
 * available under the terms of the Eclipse Public License 2.0 
 * which is available at https://www.eclipse.org/legal/epl-2.0/ 
 * 
 * SPDX-License-Identifier: EPL-2.0
 *******************************************************************************/

const fs = require("fs");
const yargs = require("yargs");
const ELK = require("elkjs");
const elksvg = require("elkjs-svg");

const elk = new ELK();

/**
 * Work around two limitations in elkjs-svg 0.2.1's edge registration:
 * - Edge endpoints may be port ids, not just node ids.
 * - Edge section points use the effective org.eclipse.elk.json.edgeCoords
 *   coordinate system. ELK emits `container` in CONTAINER mode, but omits it
 *   in PARENT and ROOT mode.
 * Registering an edge in the matching group keeps the SVG transform consistent
 * with the coordinates of its section points.
 */
function createSvgRenderer() {
    const renderer = new elksvg.Renderer();
    const edgeCoordsOption = "org.eclipse.elk.json.edgeCoords";
    // ELK accepts the fully qualified layout option id or any suffix starting
    // at a dot, e.g. "elk.json.edgeCoords" or "edgeCoords".
    const edgeCoordsAliases = edgeCoordsOption
        .split(".")
        .map((_, index, parts) => parts.slice(index).join("."));

    function getEdgeCoords(layoutOptions) {
        for (const alias of edgeCoordsAliases) {
            if (layoutOptions && layoutOptions[alias] !== undefined) {
                return layoutOptions[alias];
            }
        }
        return undefined;
    }

    renderer.registerEdges = function(node, inheritedEdgeCoords) {
        const isRoot = inheritedEdgeCoords === undefined;
        if (isRoot) {
            this._rootId = node.id;
        }

        const option = getEdgeCoords(node.layoutOptions);
        const edgeCoords = option && option !== "INHERIT"
            ? option
            : (isRoot ? "CONTAINER" : inheritedEdgeCoords);

        for (const edge of node.edges || []) {
            const container = edge.container ||
                (edgeCoords === "ROOT" ? this._rootId : node.id);
            if (this._edgeParents[container]) {
                this._edgeParents[container].push(edge);
            }
        }
        for (const child of node.children || []) {
            this.registerEdges(child, edgeCoords);
        }
    };

    // The default elkj format describes directed edges. elkjs-svg however
    // registers an "arrow" marker in <defs> but never references it, so every
    // edge is rendered without an arrowhead (kieler/elkjs#337). Attach the
    // marker to each rendered edge unless the graph itself already provides a
    // marker-end attribute, which allows opting out with "none".
    for (const method of ["renderPolyline", "renderPath"]) {
        const renderEdge = renderer[method];
        renderer[method] = function(edge, bends) {
            const element = renderEdge.call(this, edge, bends);
            const attributes = element.attributes || {};
            if (attributes["marker-end"] == null) {
                element.attributes = { ...attributes, "marker-end": "url(#arrow)" };
            }
            return element;
        };
    }

    return renderer;
}

const usage = "Supply an elkj graph directly with the -g option or read in an elkj graph from a file with the -f option."
const options = yargs.usage(usage)
                     .option("g", {alias: "graph", describe: "Input elkj graph", type: "string", demandOption: false})
                     .option("f", {alias: "file", describe: "Input file", type: "string", demandOption: false})
                     .option("s", {alias: "svg", describe: "Render output as svg and write to file", type: "string", demandOption: false})
                     .option("c", {alias: "css", describe: "CSS to be used for svg", type: "string", demandOption: false})
                     .option("l", {alias: "logging", describe: "Enable elkjs logging", type: "boolean", demandOption: false})
                     .option("t", {alias: "time", describe: "Enable elkjs execution time measuring", type: "boolean", demandOption: false})
                     .help(true)
                     .argv;

let graph = {}
let logging = false
let measureExecutionTime = false

if (options.g !== undefined) {
    console.log(options.g);
    graph = JSON.parse(options.g);

} else if (options.f !== undefined) {
    s = fs.readFileSync(options.f, "utf8");
    // Preserve newlines, etc. - use valid JSON
    s = s.replace(/\\n/g, "\\n")
    .replace(/\\'/g, "\\'")
    .replace(/\\"/g, '\\"')
    .replace(/\\&/g, "\\&")
    .replace(/\\r/g, "\\r")
    .replace(/\\t/g, "\\t")
    .replace(/\\b/g, "\\b")
    .replace(/\\f/g, "\\f");
    // Remove non-printable and other non-valid JSON characters
    s = s.replace(/[\u0000-\u0019]+/g,"");
    graph = JSON.parse(s);
} else {
    console.log("Please supply an elkg graph. Use --help for usage information.")
    process.exit();
}

elk.layout(graph, {"logging": options.l, "measureExecutionTime": options.t})
       .then(function(g) {
            if (options.s !== undefined) {
                const renderer = createSvgRenderer();
                let svg = {};
                if (options.c !== undefined) {
                    let css = fs.readFileSync(options.c, "utf-8");
                    svg = renderer.toSvg(g, css);
                } else {
                    svg = renderer.toSvg(g);
                }
                fs.writeFileSync(options.s, svg, "utf-8");
            }
            console.log(JSON.stringify(g))
        })
       .catch(console.error);
