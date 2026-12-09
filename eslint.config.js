import EsLint, {
  VUE,
  REACT
} from "@mt-kit/eslint-config";
import {
  defineConfig,
  globalIgnores
} from "eslint/config";

const REACT_FILES = [
  "packages-react/**/*.{js,jsx,ts,tsx}",
  "packages-fetch/request-axios/stories/**/*.{jsx,tsx}",
  "packages-theme/global-style/stories/**/*.{jsx,tsx}"
];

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
      ...REACT_FILES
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
    files: REACT_FILES,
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
