import {
  writeFileSync
} from "node:fs";
import {
  fileURLToPath
} from "node:url";

import {
  scanCatalog
} from "../dist/index.mjs";

const catalog = scanCatalog(fileURLToPath(new URL("../../../", import.meta.url)));

writeFileSync(new URL("../dist/catalog.json", import.meta.url), `${JSON.stringify(catalog, null, 2)}\n`);
