/**
 * 终端多选界面。Clack 接管按键、光标和屏幕重绘，本模块根据当前终端尺寸生成每一帧。
 * 每个选项占两行，第一行是 Skill 名称和勾选状态，第二行是从 SKILL.md 读取的说明。
 * 此模块只返回选择结果，目录创建和文件复制由 CLI 入口处理。
 */

import {
  isCancel,
  MultiSelectPrompt
} from "@clack/core";
import cliTruncate from "cli-truncate";
import colors from "picocolors";

// 键位按用途分组。空间足够时合并成一行，窄终端分别显示导航和确认操作。
const keyHelp = [
  "↑↓ 移动 · 空格 勾选",
  "回车 确认 · Esc 取消"
];

const singleLineHelp = keyHelp.join(" · ");

/**
 * 显示项目级安装菜单。Clack 处理键盘输入、勾选状态和终端重绘，渲染函数负责固定两行的选项布局。
 *
 * @param {Iterable<{name: string, description?: string}>} skills - 按名称排列的包内 Skill。
 * @returns {Promise<string[]>} 已选 Skill 的名称，取消时为空数组。
 */
export async function showSkillMenu(skills) {

  // 保持包内清单顺序；将名称作为 Clack 的选项值，安装入口仍能用它查找源目录。
  // 描述缺失时使用空字符串，确保该选项在视口中依然占两行。
  const options = Array.from(skills, ({
    name, description
  }) => {
    return {
      value: name,
      description: description ?? ""
    };
  });

  // 保存可视区域的首项索引，使光标在当前可见范围内移动时列表可以留在原处。
  let firstVisible = 0;

  const prompt = new MultiSelectPrompt({
    options,
    validate(values) {

      // 在回车提交时校验勾选结果。空选择会留在菜单内，由下面的 error 状态显示提示。
      if (values.length === 0) {
        return "请至少选择一个 Skill。";
      }

      return undefined;
    },
    render: () => {

      // cursor 标记当前键盘焦点，selection 保存所有勾选项，包括滚出视口的选项。
      const {
        state, value: selection, cursor, error
      } = prompt;

      // 给终端右边缘预留一列，避免刚好写满一行时触发自动换行。
      const columns = Math.max(1, (process.stdout.columns || 80) - 1);

      // 提交后把交互列表收起为一行摘要，之后由 CLI 逐个打印实际安装结果。
      if (state === "submit") {
        return colors.green(cliTruncate(`已选择 ${selection.length} 个 Skill`, columns));
      }

      // 取消时清空列表，由入口统一输出取消提示。
      if (state === "cancel") {
        return "";
      }

      // 在窄终端拆开键位提示。标题、校验提示和光标共预留三行，选项只占剩余的成对行。
      const footer = cliTruncate(singleLineHelp, columns) === singleLineHelp ? [
        singleLineHelp
      ] : keyHelp;

      const visibleCount = Math.max(1, Math.floor(((process.stdout.rows || 24) - 3 - footer.length) / 2));

      // 保留原首项，同时限制它在可容纳当前光标的位置。向上越界时从光标所在项开始，
      // 向下越界时把光标留在最后一项。末尾和缩放终端时也按新的可见行数重新计算。
      firstVisible = Math.max(0, cursor - visibleCount + 1, Math.min(firstVisible, cursor, options.length - visibleCount));

      const visibleOptions = options.slice(firstVisible, firstVisible + visibleCount);

      const heading = `选择 Skills  ${cursor + 1}/${options.length} · 已选 ${selection.length}`;

      const lines = [
        colors.bold(cliTruncate(heading, columns))
      ];

      for (const [
        offset,
        option
      ] of visibleOptions.entries()) {

        // slice 后的 offset 从零开始，加上首项索引才对应 Clack 在完整列表里的光标位置。
        const focused = firstVisible + offset === cursor;

        const selected = selection.includes(option.value);

        // 焦点用 > 表示，勾选用 [x] 表示，关闭终端颜色时也能区分两个状态。
        const pointer = focused ? colors.cyan(">") : colors.dim("│");

        const checkbox = selected ? colors.green("[x]") : "[ ]";

        const title = focused ? colors.bold(colors.cyan(option.value)) : option.value;

        // 竖线让 Clack 重绘时保留描述的行首缩进。两行都按终端列宽截断，
        // 中文等全角字符按实际显示宽度计入，过长时以省略号收尾。
        lines.push(
            cliTruncate(`${pointer} ${checkbox} ${title}`, columns),
            colors.dim(cliTruncate(`│     ${option.description}`, columns))
        );
      }

      if (state === "error") {
        lines.push(colors.yellow(cliTruncate(error, columns)));
      }

      lines.push(...footer.map(line => {
        return colors.dim(cliTruncate(line, columns));
      }));

      // Clack 根据最后一行的光标位置计算重绘范围，保留末尾换行以便后续清除旧帧。
      return `${lines.join("\n")}\n`;
    }
  });

  const selected = await prompt.prompt();

  // Clack 用独立的标记值报告 Esc 等取消操作，转为空列表供入口统一处理。
  return isCancel(selected) ? [] : selected;
}
