/**
 * 校验 MT Skills 的发布源文件。脚本检查入口元数据、文档引用、Codex 展示配置和代码围栏。
 * 所有检查只读取文件，发现的问题会汇总到 stderr，供本地构建和 CI 一次查看。
 */

import fs from "node:fs";
import path from "node:path";
import {
  fileURLToPath
} from "node:url";

// 以脚本文件的位置定位 skills 目录，从仓库根目录或其他目录调用时都检查同一份源文件。
const currentFile = fileURLToPath(import.meta.url);

const currentDir = path.dirname(currentFile);

const root = path.resolve(currentDir, "..");

const errors = [];

// 只把包含 SKILL.md 的一级子目录识别为 Skill。排序后，每次检查的输出顺序一致。
const skillDirs = fs.readdirSync(root, {
  withFileTypes: true
}).filter(entry => {
  return entry.isDirectory() && fs.existsSync(path.join(root, entry.name, "SKILL.md"));
}).map(entry => {
  return entry.name;
}).toSorted((a, b) => {
  return a.localeCompare(b, "en");
});

/**
 * 用统一的 UTF-8 编码读入 Markdown 和 YAML 源文件。
 *
 * @param {string} file - 要读取的文件路径。
 * @returns {string} 文件的文本内容。
 */
function read(file) {
  return fs.readFileSync(file, "utf8");
}

/**
 * 检查以三个反引号开头的代码围栏标记是否成对出现。
 * 这里用奇偶性发现常见的漏关围栏问题，检查范围限于行首的反引号标记。
 *
 * @param {string} file - 要检查的 Markdown 文件路径。
 * @returns {void} 发现奇数个标记时记录错误。
 */
function checkCodeFences(file) {
  const text = read(file);

  const count = (text.match(/^```/gm) || []).length;

  if (count % 2 !== 0) {
    errors.push(`${file}: code fences are not balanced`);
  }
}

/**
 * 递归收集目录中的 Markdown 文件，供文档链接和代码围栏检查共用。
 * 根据目录项类型递归到普通子目录，符号链接不会被当作子目录遍历。
 *
 * @param {string} dir - 开始扫描的目录。
 * @returns {string[]} 扫描到的 Markdown 文件路径。
 */
function listMarkdownFiles(dir) {
  const result = [];

  const entries = fs.readdirSync(dir, {
    withFileTypes: true
  });

  for (const entry of entries) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      result.push(...listMarkdownFiles(full));

      continue;
    }

    if (entry.isFile() && full.endsWith(".md")) {
      result.push(full);
    }
  }

  return result;
}

/**
 * 检查文档引用的相对路径。目标必须在当前 Skill 的目录范围内，且能解析为文件，
 * 这样把该 Skill 独立复制到其他项目时，随目录一起分发的文档仍能被找到。
 *
 * @param {string} skillRoot - 当前 Skill 的根目录。
 * @param {string} file - 包含引用的 Markdown 文件路径。
 * @param {string} markdown - 源文件的内容。
 * @param {boolean} isEntrypoint - 当前文件是否为 Skill 入口 SKILL.md。
 * @returns {void} 将越界或找不到目标的引用记入错误列表。
 */
function checkReferences(skillRoot, file, markdown, isEntrypoint) {
  const references = new Set();

  // SKILL.md 还会用行内代码写 references/ 路径来指引 Agent 读取资料，因此也收集这类引用。
  if (isEntrypoint) {
    for (const match of markdown.matchAll(/`(references\/[^ `\r\n]+)`/g)) {
      references.add(match[1]);
    }
  }

  // 普通 Markdown 链接只提取文件路径部分，忽略锚点和外部 URL。
  for (const [
    ,
    target
  ] of markdown.matchAll(/\]\(([^()\s#]+\.md)(?:#[^()\s]*)?\)/g)) {
    if (!(/^(?:[a-z][\w+.-]*:|\/\/)/i).test(target)) {
      references.add(target);
    }
  }

  for (const reference of references) {

    // 先从引用所在的文件解析目标，再用相对 Skill 根目录的结果检查是否跨出目录。
    const target = path.resolve(path.dirname(file), reference);

    const relative = path.relative(skillRoot, target);

    if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      errors.push(`${file}: reference must stay inside the skill: ${reference}`);
    } else if (!fs.statSync(target, {
      throwIfNoEntry: false
    })?.isFile()) {
      errors.push(`${file}: missing reference ${reference}`);
    }
  }
}

// 按 Skill 分别检查入口、同目录下的文档和 Codex 配置，汇总结果后再决定退出码。
for (const dir of skillDirs) {
  const skillRoot = path.join(root, dir);

  const skillFile = path.join(skillRoot, "SKILL.md");

  const skillText = read(skillFile);

  // 只读取入口开头由 --- 分隔的元数据。缺少元数据时跳到下一个 Skill。
  const frontmatter = skillText.match(/^---\n([\s\S]*?)\n---\n/);

  if (!frontmatter) {
    errors.push(`${dir}: missing SKILL.md frontmatter`);

    continue;
  }

  const nameMatch = frontmatter[1].match(/^name:([^\r\n]+)$/m) || [];

  const descriptionMatch = frontmatter[1].match(/^description:([^\r\n]+)$/m) || [];

  const trimmedName = nameMatch[1]?.trim();

  const trimmedDescription = descriptionMatch[1]?.trim();

  // 名称与目录保持一致，描述长度按本仓库的 Skill 约定校验。
  if (trimmedName !== dir || !(/^[a-z0-9-]+$/).test(trimmedName || "")) {
    errors.push(`${dir}: invalid name "${trimmedName || ""}"`);
  }

  if (!trimmedDescription || trimmedDescription.length < 80 || trimmedDescription.length > 1024) {
    errors.push(`${dir}: description length must be 80-1024 chars`);
  }

  if (skillText.includes("../")) {
    errors.push(`${dir}: SKILL.md should not reference parent directories; keep the skill self-contained`);
  }

  for (const file of listMarkdownFiles(skillRoot)) {

    // 入口已经读过，直接复用文本；其他文档读取后按它所在的目录解析链接。
    checkReferences(skillRoot, file, file === skillFile ? skillText : read(file), file === skillFile);
  }

  const openaiFile = path.join(skillRoot, "agents", "openai.yaml");

  // Codex 展示配置采用带引号的简述和默认提示词。默认提示词需点名当前 Skill。
  if (fs.existsSync(openaiFile)) {
    const yaml = read(openaiFile);

    const shortDescriptionMatch = yaml.match(/short_description:\s*"([^"]+)"/);

    const defaultPromptMatch = yaml.match(/default_prompt:\s*"([^"]+)"/);

    const shortDescription = shortDescriptionMatch?.[1];

    const defaultPrompt = defaultPromptMatch?.[1];

    if (!shortDescription || shortDescription.length < 25 || shortDescription.length > 64) {
      errors.push(`${dir}: short_description length must be 25-64 chars`);
    }

    if (!defaultPrompt?.includes(`$${dir}`)) {
      errors.push(`${dir}: default_prompt should mention $${dir}`);
    }
  } else {
    errors.push(`${dir}: missing agents/openai.yaml`);
  }
}

// 围栏检查覆盖整个 skills 目录，包括总览文档和因缺少元数据而跳过的 SKILL.md。
for (const file of listMarkdownFiles(root)) {
  checkCodeFences(file);
}

// 报告完整错误清单后以非零状态结束，使构建或 CI 能识别校验失败。
if (errors.length > 0) {
  console.error(errors.join("\n"));

  process.exit(1);
}

console.info(`OK ${skillDirs.length} skills validated`);
