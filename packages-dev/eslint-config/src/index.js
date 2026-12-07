import {
  defineConfig
} from "eslint/config";

import {
  javascript,
  command,
  comments,
  ignores,
  importX,
  jsdoc,
  jsx,
  jsonc,
  react,
  regexp,
  stylistic,
  typescript,
  unicorn,
  vue,
  prettier
} from "./config/index.js";

const BASE = [
  javascript,
  command,
  comments,
  importX,
  jsdoc,
  jsonc,
  regexp,
  stylistic,
  typescript,
  unicorn,
  prettier
].flat();

const VUE_FILES = [
  "**/*.vue"
];

const DEFAULT = defineConfig([
  ignores,
  {
    ignores: VUE_FILES,
    extends: BASE
  }
]);

const VUE = defineConfig([
  DEFAULT,
  {
    files: VUE_FILES,
    extends: [
      BASE,
      vue
    ]
  }
]);

const REACT = [
  DEFAULT,
  jsx,
  react
].flat();

export default DEFAULT;

export {
  REACT,
  VUE
};
