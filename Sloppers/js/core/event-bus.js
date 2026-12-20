window.Sloppers.define("core/event-bus", function () {
  "use strict";

  const listeners = Object.create(null);

  function on(eventName, fn) {
    if (typeof eventName !== "string" || typeof fn !== "function") return function () {};
    if (!listeners[eventName]) listeners[eventName] = [];
    listeners[eventName].push(fn);
    return function off() {
      const list = listeners[eventName];
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx !== -1) list.splice(idx, 1);
    };
  }

  function emit(eventName, payload) {
    const list = listeners[eventName];
    if (!list || list.length === 0) return;
    const snapshot = list.slice();
    for (let i = 0; i < snapshot.length; i++) {
      snapshot[i](payload);
    }
  }

  return {
    on: on,
    emit: emit
  };
});
