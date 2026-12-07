/**
 * 将实例的原型方法绑定到实例，保留子类的覆盖方法。
 */
export default function bindMethods<T extends object>(instance: T): void {

  /**
   * 从最接近实例的原型开始，使子类的覆盖方法优先生效。
   */
  let prototype: object | null = Object.getPrototypeOf(instance);

  /**
   * 记录已被实例或子类占用的名称，包括访问器。
   */
  const visited = new Set(Object.getOwnPropertyNames(instance));

  /**
   * 沿继承链处理类的方法，到 Object.prototype 时停止。
   */
  while (prototype && prototype !== Object.prototype) {

    /**
     * 枚举当前原型的自有属性，包括不可枚举的类方法。
     */
    for (const name of Object.getOwnPropertyNames(prototype)) {

      /**
       * 仅读取未被覆盖的属性描述符，避免求值 getter。
       */
      const descriptor = visited.has(name) ? undefined : Object.getOwnPropertyDescriptor(prototype, name);

      /**
       * 记录每个名称，包括不参与绑定的访问器及其他属性。
       */
      visited.add(name);

      /**
       * 构造器和访问器继续通过原型访问。
       */
      if (name !== "constructor" && typeof descriptor?.value === "function") {

        /**
         * 把绑定后的方法存为实例属性，使解构调用保留 this。
         */
        instance[name as keyof T] = descriptor.value.bind(instance);
      }
    }

    /**
     * 进入父类原型，继续绑定尚未处理的继承方法。
     */
    prototype = Object.getPrototypeOf(prototype);
  }
}
