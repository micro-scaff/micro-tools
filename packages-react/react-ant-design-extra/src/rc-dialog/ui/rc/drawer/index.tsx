import type React from "react";
import {
  Drawer as AntDrawer,
  DrawerProps
} from "antd";

import {
  ModelSize,
  transformWidthSize,
  usePropsContent,
  usePropsSize,
  useHandleOnClose,
  usePropsClassNameOnBody,
  usePropsBackdrop,
  usePropsClosable,
  usePropsEsc,
  usePropsZIndex,
  useStateOpen,
  usePropsBackdropClosable,
  usePropsOptions,
  useStateDataLoading
} from "../../../model";
import Footer from "../footer";
import Header from "../header";

export default function Drawer(): React.ReactElement {
  const content = usePropsContent();

  const handleOnClose = useHandleOnClose();

  const size = usePropsSize();

  const open = useStateOpen();

  const classNameOnBody = usePropsClassNameOnBody();

  const backdrop = usePropsBackdrop();

  const closable = usePropsClosable();

  const esc = usePropsEsc();

  const zIndex = usePropsZIndex();

  const backdropClosable = usePropsBackdropClosable();

  const {
    height,
    width: _width,
    destroyOnClose: _destroyOnClose,
    ...options
  } = usePropsOptions() as DrawerProps;

  // v5 的上下抽屉由 height 控制，未指定尺寸时保留 antd 的默认高度。
  const vertical = options.placement === "top" || options.placement === "bottom";

  const drawerSize = vertical
    ? height ?? (size ? transformWidthSize(size) : options.size)
    : transformWidthSize(size || ModelSize.M);

  const dataLoading = useStateDataLoading();

  return (
    <AntDrawer
      {...options}
      closable={closable}
      destroyOnHidden
      footer={<Footer />}
      keyboard={esc}
      loading={dataLoading}
      mask={{
        enabled: backdrop,
        closable: backdropClosable
      }}
      onClose={handleOnClose}
      open={open}
      rootClassName={classNameOnBody}
      size={drawerSize}
      title={<Header />}
      zIndex={zIndex}>
      {content}
    </AntDrawer>
  );
}
