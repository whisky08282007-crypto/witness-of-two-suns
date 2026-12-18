// objects.js — the interaction system. Every visible thing is an object with live facts and actions.
// Anything with data-obj="<id>" in the page, any picked 3D body, and any floating label opens the inspector.
// Objects are registered by main.js (it owns the actions). Exposes W2S.objects. See DESIGN.md.
(function (W2S) {
  const reg = new Map();
  // def: { id, kind, name(G), info(G) -> [[label, value]], actions(G) -> [{id, label, cost?, disabled?, run(G)}] }
  // An id may end in ':*' to match a family, e.g. 'record:*' handles 'record:3'; the suffix is passed as arg.
  function register(def) { reg.set(def.id, def); }
  function resolve(id) {
    if (!id) return null;
    if (reg.has(id)) return { def: reg.get(id), arg: null };
    const k = id.indexOf(':'), fam = k > 0 ? id.slice(0, k) + ':*' : null;
    return fam && reg.has(fam) ? { def: reg.get(fam), arg: id.slice(k + 1) } : null;
  }
  // Snapshot an object for display. Returns null if it no longer exists.
  function inspect(id, G) {
    const r = resolve(id); if (!r) return null;
    const { def, arg } = r;
    try {
      const name = def.name(G, arg); if (name == null) return null;
      return { id, kind: def.kind, name, info: def.info ? def.info(G, arg) : [], actions: def.actions ? def.actions(G, arg) : [] };
    } catch (e) { return null; }
  }
  function act(id, actionId, G) {
    const o = inspect(id, G); if (!o) return false;
    const a = o.actions.find(x => x.id === actionId); if (!a || a.disabled) return false;
    a.run(G); return true;
  }
  W2S.objects = { register, inspect, act, list: () => [...reg.keys()] };
})(window.W2S = window.W2S || {});
