import {
  isValidElement
} from "react";

import {
  isNil as _isNil,
  map as _map
} from "lodash-es";

import {
  IItemResolved,
  TItems
} from "../types";

export default function convertItems(o: TItems, ignoreEmpty?: boolean): IItemResolved[] {
  if (!o) {
    return [];
  }

  const arr: (IItemResolved | null)[] = Array.isArray(o) ? o : _map(o, (v, k) => {
    return {
      k,
      v
    };
  }).map(kv => {
    if (!kv || typeof kv.v === "function") {
      return null;
    }

    const {
      k,
      v
    } = kv;

    let displayV = v;

    if (!_isNil(v) && typeof v !== "string" && !isValidElement(v)) {
      displayV = String(displayV);
    }

    return {
      key: k,
      k,
      v: displayV
    };
  });

  return arr.flatMap((item, index) => {
    if (!item || (ignoreEmpty && _isNil(item.v))) {
      return [];
    }

    return [
      {
        ...item,
        key: item.key ?? String(index)
      }
    ];
  });
}
