#!/usr/bin/env node
import {
  run
} from "../dist/index.mjs";

try {
  await run(process.argv);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
