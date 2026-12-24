const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ipv = require("./ipv.js");
assert.equal(ipv.crc(ipv.bytes("123456789")), 0xcbf43926);
assert.throws(() => ipv.parse(new Uint8Array()), /nonempty/);
assert.throws(() => ipv.parse(new Uint8Array(32)), /uncompressed/);
for (const name of ["Soratelier.html","android/build/index.html","windows/app/index.html"]) {
  const page = fs.readFileSync("out/"+name, "utf8");
  assert(!page.includes("/* CODE */") && !page.includes("/* STYLE */"));
  const scripts = [...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
  assert(scripts.some(m => m[1].length > 500000));
  for (const m of scripts) new vm.Script(m[1], {filename:name});
  if (name.startsWith("android")) assert(!/@(plane|harbour|bloom)@/.test(page));
  if (name.startsWith("windows")) assert(page.includes("connectDesktop()"));
  console.log("OK", name);
}
