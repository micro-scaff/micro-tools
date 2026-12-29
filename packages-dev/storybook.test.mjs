import {
  globSync,
  readFileSync,
  statSync
} from "node:fs";
import {
  dirname,
  join
} from "node:path";
import {
  test
} from "node:test";
import assert from "node:assert/strict";

// 从清单找到预期站点，确保整个输出目录被清空时也能发现。
const manifests = globSync([
  "packages-*/package.json",
  "packages-*/*/package.json"
]);

for (const file of manifests) {
  const pkg = JSON.parse(readFileSync(file, "utf8"));

  if (!pkg.scripts?.["build-storybook"]) {
    continue;
  }

  test(`${pkg.name} includes the Storybook manager and stories`, () => {
    const output = join(dirname(file), "storybook-static");

    for (const page of [
      "index.html",
      "iframe.html"
    ]) {
      assert.ok(statSync(join(output, page)).size > 0, page);
    }

    const index = JSON.parse(readFileSync(join(output, "index.json"), "utf8"));

    assert.ok(Object.keys(index.entries).length > 0);
  });
}
