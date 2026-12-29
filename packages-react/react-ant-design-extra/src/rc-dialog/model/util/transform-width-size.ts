import {
  ESize
} from "../enum";

const sizes: Record<ESize, number | string> = {
  [ESize.XS]: 200,
  [ESize.S]: 300,
  [ESize.M]: 400,
  [ESize.L]: 500,
  [ESize.XL]: 600,
  [ESize.XXL]: 700,
  [ESize.AUTO]: "auto",
  [ESize.ALMOST_FULL]: "90%",
  [ESize.FULL]: "100%"
};

export default function transformWidthSize(size: ESize | number): number | string {
  return typeof size === "number" ? size : sizes[size];
}
