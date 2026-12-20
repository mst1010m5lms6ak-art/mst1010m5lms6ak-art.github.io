(function (global) {
  "use strict";

  const modules = Object.create(null);

  function define(name, factory) {
    if (typeof name !== "string" || !name) {
      throw new Error("Invalid module name");
    }
    if (Object.prototype.hasOwnProperty.call(modules, name)) {
      throw new Error("Duplicate module: " + name);
    }
    const api = typeof factory === "function" ? factory(get) : factory;
    modules[name] = Object.freeze(api);
    return modules[name];
  }

  function get(name) {
    if (!Object.prototype.hasOwnProperty.call(modules, name)) {
      throw new Error("Module not found: " + name);
    }
    return modules[name];
  }

  function has(name) {
    return Object.prototype.hasOwnProperty.call(modules, name);
  }

  const registry = Object.freeze({
    define: define,
    get: get,
    has: has
  });

  Object.defineProperty(global, "Sloppers", {
    value: registry,
    writable: false,
    enumerable: false,
    configurable: false
  });
})(window);
