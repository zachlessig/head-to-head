// A job that goes up to the server and comes back down through cleanRemote must keep every
// field the app saves. Review 2026-12-09: park-strip heads came back as 15 ft full circles
// (kind STRIP and h.strip were dropped) and the valve box size was lost.
const fs = require("fs");
const path = require("path");
const E = require("../js/engine.js");

const src = fs.readFileSync(path.join(__dirname, "../js/app.js"), "utf8");
function grab(name) {
  const start = src.indexOf("  function " + name + "(");
  if (start < 0) throw new Error("can't find " + name + " in app.js");
  let i = src.indexOf("{", start), depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) break;
  }
  return src.slice(start, i + 1);
}
const numLine = src.match(/\n\s*const num = .*\n/)[0];
const make = new Function(
  "DEFAULT_CENTER",
  numLine + grab("cleanHead") + grab("cleanRemote") + "\nreturn { cleanHead, cleanRemote };",
);
const { cleanHead, cleanRemote } = make({ lat: 41, lng: -111 });

let fails = 0;
function eq(a, b, msg) {
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    fails++;
    console.log("FAIL", msg, "\n  got", JSON.stringify(a), "\n  want", JSON.stringify(b));
  } else console.log("ok  ", msg);
}

// a 4 ft park strip gets strip nozzles
const strip = [[0, 0], [4, 0], [4, 40], [0, 40]].map(([x, y]) => ({ x, y }));
const out = E.layoutJob({ areas: [{ outer: strip, mode: "auto" }], psi: 50, cap: 12 });
const heads = out.heads.map(cleanHead);
eq(heads.some((h) => h.kind === "STRIP"), true, "test yard really has park-strip heads");

const job = {
  id: "abcd1234",
  name: "Strip",
  boxSize: "jumbo",
  shapes: [],
  layout: { heads, areas: [], zones: [], totals: {}, gapPts: [], sig: "s", parts: {} },
};
const back = cleanRemote(JSON.parse(JSON.stringify(job)));
eq(back.boxSize, "jumbo", "valve box size survives a sync");
back.layout.heads.forEach((h, i) => {
  const a = heads[i];
  ["kind", "label", "r", "arc", "dir", "zone"].forEach((k) =>
    eq(h[k], a[k], "head " + i + " " + k + " survives a sync"),
  );
  eq(h.strip, a.strip, "head " + i + " strip shape survives a sync");
});
// every head field the app saves is one cleanRemote keeps
const kept = Object.keys(back.layout.heads[0]);
eq(Object.keys(heads[0]).filter((k) => !kept.includes(k)), [], "no head field is dropped by a sync");

if (fails) {
  console.log(fails + " failed");
  process.exit(1);
}
console.log("all passed");
