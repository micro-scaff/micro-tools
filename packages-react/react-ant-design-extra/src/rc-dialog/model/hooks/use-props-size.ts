import type {
  ESize
} from "../enum";
import useModelProps from "./_use-model-props";

export default function usePropsSize(): number | ESize | undefined {
  return useModelProps().size;
}
