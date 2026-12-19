import assert from 'node:assert/strict'
import { collectContent } from './content-inventory.mjs'
import { readPrecache } from './content-build.mjs'

const report = collectContent()
const precache = new Set(readPrecache().map(entry => entry.url))
for (const { path } of report.resources) assert.ok(!precache.has(path), 'Content precached: ' + path)
console.log(JSON.stringify(report, null, 2))
