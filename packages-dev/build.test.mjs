import {
  createRequire
} from "node:module";
import {
  test
} from "node:test";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);

test("utils exposes the same API through import and require", async () => {
  const entry = require("../packages-utils/package.json").exports["."];

  const esm = await import(`../packages-utils/${entry.import}`);

  const cjs = require(`../packages-utils/${entry.require}`);

  assert.equal(typeof esm.animationFrameThrottle, "function");
  assert.deepEqual(new Set(Object.keys(esm)), new Set(Object.keys(cjs)));
});

const packages = {
  "packages-conf": "ICONFONT_URL",
  "packages-envs": "config",
  "packages-lit": "Button",
  "packages-react/react-rc": "KeyValue",
  "packages-react/react-ant-design-extra": "open",
  "packages-style": "cssEllipsis"
};

for (const [
  directory,
  name
] of Object.entries(packages)) {
  const manifest = require(`../${directory}/package.json`);

  test(`${manifest.name} loads in Node without a bundler or DOM`, async () => {
    const entry = manifest.exports?.["."]?.import ?? manifest.main;

    const api = await import(`../${directory}/${entry}`);

    assert.ok(api[name], `${manifest.name} should export ${name}`);
  });
}
