import type React from "react";
import {
  Button,
  Space
} from "antd";

import {
  useHandleOnClose,
  useHandleOnSubmit,
  useStateLocked,
  ModelLockState,
  usePropsFooterExtra,
  usePropsOk,
  usePropsCancel,
  usePropsIsSubmit
} from "../../../model";

export default function Footer(): React.ReactElement {
  const handleOnClose = useHandleOnClose();

  const handleOnSubmit = useHandleOnSubmit();

  const locked = useStateLocked();

  const footerExtra = usePropsFooterExtra();

  const ok = usePropsOk();

  const cancel = usePropsCancel();

  const isSubmit = usePropsIsSubmit();

  const {
    label: okLabel = "提交",
    onClick: onOk,
    ...okButtonProps
  } = typeof ok === "string" ? {
    label: ok
  } : ok ?? {};

  const {
    label: cancelLabel = "关闭",
    onClick: onCancel,
    ...cancelButtonProps
  } = typeof cancel === "string" ? {
    label: cancel
  } : cancel ?? {};

  return (
    <Space>
      {footerExtra}

      <Button
        {...cancelButtonProps}
        onClick={event => {
          onCancel?.(event);
          handleOnClose();
        }}>
        {cancelLabel}
      </Button>

      {isSubmit && (
        <Button
          type="primary"
          {...okButtonProps}
          loading={locked === ModelLockState.LOADING || okButtonProps.loading}
          onClick={event => {
            onOk?.(event);
            handleOnSubmit();
          }}>
          {okLabel}
        </Button>
      )}
    </Space>
  );
}
