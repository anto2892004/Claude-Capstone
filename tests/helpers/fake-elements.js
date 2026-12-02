const ALLOWED_MEMBERS = new Set([
  'value',
  'textContent',
  'setAttribute',
  'removeAttribute',
  'addEventListener',
]);

const CLICK_EVENT = 'click';

function toText(candidate) {
  return candidate === null ? '' : String(candidate);
}

function createState(initialValue) {
  return {
    value: toText(initialValue),
    textContent: '',
    attributes: new Map(),
    listeners: new Map(),
    calls: [],
  };
}

function createMembers(state) {
  return {
    setAttribute(name, attributeValue) {
      state.attributes.set(String(name), String(attributeValue));
    },
    removeAttribute(name) {
      state.attributes.delete(String(name));
    },
    addEventListener(type, listener) {
      const key = String(type);
      const registered = state.listeners.get(key) ?? [];
      registered.push(listener);
      state.listeners.set(key, registered);
    },
  };
}

function createProbe(state) {
  return {
    get value() {
      return state.value;
    },
    set value(newValue) {
      state.value = toText(newValue);
    },
    get textContent() {
      return state.textContent;
    },
    get calls() {
      return Array.from(state.calls);
    },
    getAttribute(name) {
      return state.attributes.get(String(name)) ?? null;
    },
    hasAttribute(name) {
      return state.attributes.has(String(name));
    },
    click() {
      const registered = state.listeners.get(CLICK_EVENT) ?? [];
      Array.from(registered).forEach((listener) => listener({ type: CLICK_EVENT }));
    },
    listenerCount(type = CLICK_EVENT) {
      return (state.listeners.get(type) ?? []).length;
    },
  };
}

function rejectMember(member) {
  throw new Error(`Fake element does not allow member "${member}".`);
}

function createStrictElement(state) {
  const members = createMembers(state);
  return new Proxy(
    {},
    {
      get(_target, member) {
        if (typeof member === 'symbol' || member === 'then') {
          return undefined;
        }
        if (!ALLOWED_MEMBERS.has(member)) {
          rejectMember(member);
        }
        state.calls.push(member);
        return member in members ? members[member] : state[member];
      },
      set(_target, member, newValue) {
        if (typeof member === 'symbol') {
          return true;
        }
        if (member !== 'value' && member !== 'textContent') {
          rejectMember(member);
        }
        state.calls.push(member);
        state[member] = toText(newValue);
        return true;
      },
    },
  );
}

/** Creates a strict fake element and an unproxied probe for assertions. */
export function createFakeElement(initialValue = '') {
  const state = createState(initialValue);
  return { element: createStrictElement(state), probe: createProbe(state) };
}

/** Creates a fake document whose getElementById returns fakes for the listed ids, else null. */
export function createFakeDocument(idList) {
  const elements = new Map();
  const probes = {};
  idList.forEach((id) => {
    const { element, probe } = createFakeElement();
    elements.set(id, element);
    probes[id] = probe;
  });
  const document = {
    getElementById(id) {
      return elements.has(id) ? elements.get(id) : null;
    },
  };
  return { document, probes };
}
