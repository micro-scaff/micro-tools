export default {
  extends: [
    "./index.mjs"
  ],
  overrides: [
    {
      customSyntax: "postcss-html",
      files: [
        "*.(html|vue)",
        "**/*.(html|vue)"
      ],
      rules: {
        "selector-pseudo-class-no-unknown": [
          true,
          {
            ignorePseudoClasses: [
              "global",
              "deep",
              "slotted"
            ]
          }
        ],
        "selector-pseudo-element-no-unknown": [
          true,
          {
            ignorePseudoElements: [
              "v-deep",
              "v-global",
              "v-slotted"
            ]
          }
        ]
      }
    }
  ]
};
