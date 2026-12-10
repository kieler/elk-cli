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
 * elkjs-svg only resolves node ids in edge sources/targets. Elkjs, however,
 * may return port ids there (e.g. "C1.negative"). Replace those with the id of
 * the node owning the port so the renderer can find the edge's parent.
 * Nothing is mutated: the graph is cloned first.
 */
function prepareGraphForSvg(graph) {
    const copy = JSON.parse(JSON.stringify(graph));
    const portOwners = new Map();

    function collectPortOwners(node) {
        for (const child of node.children || []) {
            for (const port of child.ports || []) {
                portOwners.set(port.id, child.id);
            }
            collectPortOwners(child);
        }
    }

    function remapEdgeEndpoints(node) {
        for (const edge of node.edges || []) {
            edge.sources = (edge.sources || []).map(id => portOwners.get(id) || id);
            edge.targets = (edge.targets || []).map(id => portOwners.get(id) || id);
        }
        for (const child of node.children || []) {
            remapEdgeEndpoints(child);
        }
    }

    collectPortOwners(copy);
    remapEdgeEndpoints(copy);
    return copy;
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
                let renderer = new elksvg.Renderer();
                let svg = {};
                const svgGraph = prepareGraphForSvg(g);
                if (options.c !== undefined) {
                    let css = fs.readFileSync(options.c, "utf-8");
                    svg = renderer.toSvg(svgGraph, css);
                } else {
                    svg = renderer.toSvg(svgGraph);
                }
                fs.writeFileSync(options.s, svg, "utf-8");
            }
            console.log(JSON.stringify(g))
        })
       .catch(console.error);
