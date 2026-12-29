import React, {
  useState
} from "react";
import {
  Button
} from "antd";

import {
  open,
  DialogProps
} from "../../src";
import Content from "./content";

type TDemoProps = Pick<DialogProps, "mode" | "size" | "backdropClosable" | "options"> & {
  ok?: Exclude<DialogProps["ok"], string>;
  cancel?: Exclude<DialogProps["cancel"], string>;
};

export default function Demo(props: TDemoProps): React.ReactElement {
  const [
    status,
    setStatus
  ] = useState("");

  const handleClick = async (): Promise<void> => {
    setStatus("");

    try {
      const result = await open<string | false, { username: string }>({
        ...props,
        title: "编辑用户",
        content: <Content />,
        ok: props.ok ?? "保存用户",
        onSubmit: values => {
          return Promise.resolve(values?.username);
        }
      });

      setStatus(result ? `已保存 ${result}` : "已取消");
    } catch {
      setStatus("提交失败");
    }
  };

  return (
    <div>
      <Button onClick={handleClick}>编辑用户</Button>

      <p role="status">
        {status}
      </p>
    </div>
  );
}
