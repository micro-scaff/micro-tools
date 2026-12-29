import type {
  Meta,
  StoryObj
} from "@storybook/react";
import {
  expect,
  fn,
  userEvent,
  waitFor,
  within
} from "@storybook/test";

import {
  DialogMode,
  DialogSize
} from "../../src";
import Index from "./index";

const meta = {
  title: "Demo Open Dialog",
  component: Index
} satisfies Meta<typeof Index>;

type TStory = StoryObj<typeof meta>;

async function openDialog(canvas: HTMLElement, afterOpenChange?: (open: boolean) => void): Promise<HTMLElement> {
  await userEvent.click(within(canvas).getByRole("button"));
  await waitFor(() => {
    return expect(afterOpenChange).toHaveBeenCalledWith(true);
  });

  // open() 将弹层挂载在预览文档的 body 下。
  return within(canvas.ownerDocument.body).getByRole("dialog");
}

async function clickBackdrop(canvas: HTMLElement): Promise<void> {
  const backdrop = canvas.ownerDocument.querySelector(".demo-backdrop");

  if (!backdrop) {
    throw new Error("未找到遮罩点击区域");
  }

  await userEvent.click(backdrop);
}

async function expectUnmounted(dialog: HTMLElement): Promise<void> {
  await waitFor(() => {
    return expect(dialog).not.toBeInTheDocument();
  });
}

export default meta;

export const DemoOpenDialog: TStory = {
  args: {
    mode: DialogMode.MODAL,
    size: DialogSize.M,
    ok: {
      label: "保存用户",
      onClick: fn()
    },
    options: {
      afterOpenChange: fn(),
      classNames: {
        wrapper: "demo-backdrop"
      }
    }
  },
  play: async ({
    canvasElement, args
  }) => {
    const dialog = await openDialog(canvasElement, args.options?.afterOpenChange);

    await expect(dialog).toHaveStyle({
      width: "400px"
    });

    await clickBackdrop(canvasElement);
    await expect(within(canvasElement).getByRole("status")).toBeEmptyDOMElement();

    const form = within(dialog);

    await userEvent.type(form.getByLabelText("Username"), "Ada");
    await userEvent.type(form.getByLabelText("Password"), "example");
    await userEvent.click(form.getByRole("button", {
      name: "保存用户"
    }));
    await within(canvasElement).findByText("已保存 Ada");
    await expect(args.ok?.onClick).toHaveBeenCalledTimes(1);
    await expectUnmounted(dialog);
  }
};

export const CustomCancel: TStory = {
  args: {
    mode: DialogMode.MODAL,
    ok: {
      onClick: fn()
    },
    cancel: {
      label: "取消编辑",
      onClick: fn()
    },
    options: {
      afterOpenChange: fn()
    }
  },
  play: async ({
    canvasElement, args
  }) => {
    const dialog = await openDialog(canvasElement, args.options?.afterOpenChange);

    await userEvent.click(within(dialog).getByRole("button", {
      name: "取消编辑"
    }));
    await within(canvasElement).findByText("已取消");
    await expect(args.cancel?.onClick).toHaveBeenCalledTimes(1);
    await expect(args.ok?.onClick).not.toHaveBeenCalled();
    await expectUnmounted(dialog);
  }
};

export const Drawer: TStory = {
  args: {
    mode: DialogMode.DRAWER,
    size: 320,
    backdropClosable: true,
    options: {
      afterOpenChange: fn(),
      classNames: {
        mask: "demo-backdrop"
      }
    }
  },
  play: async ({
    canvasElement, args
  }) => {
    const dialog = await openDialog(canvasElement, args.options?.afterOpenChange);

    await expect(dialog).toHaveStyle({
      width: "320px"
    });

    await clickBackdrop(canvasElement);
    await within(canvasElement).findByText("已取消");
    await expectUnmounted(dialog);
  }
};
