window.Sloppers.define("core/state-machine", function () {
  "use strict";

  function createMachine(config) {
    let current = config.initial;
    const states = config.states || Object.create(null);

    function can(nextState) {
      const def = states[current];
      if (!def || !def.to) return false;
      return def.to.indexOf(nextState) !== -1;
    }

    function transition(nextState, payload) {
      if (nextState === current) return true;
      if (!can(nextState)) return false;
      const fromDef = states[current];
      const toDef = states[nextState];
      if (toDef && typeof toDef.guard === "function" && !toDef.guard(payload, current)) {
        return false;
      }
      const prev = current;
      if (fromDef && typeof fromDef.onExit === "function") {
        fromDef.onExit(nextState, payload);
      }
      current = nextState;
      if (toDef && typeof toDef.onEnter === "function") {
        toDef.onEnter(prev, payload);
      }
      return true;
    }

    return {
      getState: function () { return current; },
      can: can,
      transition: transition
    };
  }

  return {
    createMachine: createMachine
  };
});
