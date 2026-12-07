import EsLint, {
  VUE,
  REACT
} from "@mt-kit/eslint-config";
import {
  defineConfig,
  globalIgnores
} from "eslint/config";

export default defineConfig([
  globalIgnores([
    ".pnpm-store/"
  ]),
  {
    files: [
      "**/*.{js,jsx,cjs,mjs,ts,tsx,cts,mts}",
      "**/*.vue",
      "**/*.json",
      "**/*.json5",
      "**/*.jsonc"
    ],
    ignores: [
      "./packages-vue/**/*.vue",
      "./packages-cli/cli-storybook-vue/**/*.vue",
      "./packages-demo/demo-vue/**/*.vue",
      "./packages-react/**/*.{ts,tsx,js,jsx}"
    ],
    extends: [
      EsLint
    ]
  },
  {
    files: [
      "./packages-vue/**/*.vue",
      "./packages-cli/cli-storybook-vue/**/*.vue",
      "./packages-demo/demo-vue/**/*.vue"
    ],
    extends: [
      VUE
    ]
  },
  {
    files: [
      "./packages-react/**/*.tsx",
      "./packages-react/**/*.ts",
      "./packages-react/**/*.js",
      "./packages-react/**/*.jsx"
    ],
    extends: [
      REACT
    ]
  },
  {
    files: [
      "**/*.cjs"
    ],
    languageOptions: {
      sourceType: "commonjs"
    }
  }
]);
