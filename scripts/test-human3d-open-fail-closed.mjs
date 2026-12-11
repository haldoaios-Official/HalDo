import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const engine = readFileSync(new URL("../js/haldo-human-3d-engine.js", import.meta.url), "utf8");
const start = engine.indexOf("    async function open(modelKey) {");
const end = engine.indexOf("    /* ========================================================\n       CLOSE", start);

assert.ok(start >= 0 && end > start, "The canonical Human3D.open implementation must exist.");
const openSource = engine.slice(start, end).trim();
const openScript = new Script("(" + openSource + ")", {
  filename: "haldo-human-3d-engine-open.js"
});

function createRuntime({ initializeError = null, loadSucceeds = true } = {}) {
  const events = [];
  const calls = [];
  const visible = { value: false };
  const state = {
    opened: false,
    loaded: false,
    currentModelKey: null,
    error: null,
    container: null
  };

  const runtime = {
    state,
    CONFIG: { defaultModel: "human" },
    createInterface() {
      if (!state.container) {
        state.container = {
          classList: {
            add(name) {
              calls.push(["class-add", name]);
              visible.value = true;
            },
            remove(name) {
              calls.push(["class-remove", name]);
              visible.value = false;
            }
          }
        };
      }
    },
    async initializeScene() {
      calls.push(["initializeScene"]);
      if (initializeError) throw initializeError;
    },
    resize() {
      calls.push(["resize"]);
    },
    startRendering() {
      calls.push(["startRendering"]);
    },
    stopRendering() {
      calls.push(["stopRendering"]);
    },
    async setModel(modelKey) {
      calls.push(["setModel", modelKey]);
      if (!loadSucceeds) {
        state.loaded = false;
        state.error = new Error("GLB fixture returned HTTP 404");
        return false;
      }
      state.loaded = true;
      state.currentModelKey = modelKey;
      return true;
    },
    setLoading(visible) {
      calls.push(["setLoading", visible]);
    },
    setStatus(message, type) {
      calls.push(["setStatus", message, type]);
    },
    EVENTS: {
      emit(name, detail) {
        events.push({ name, detail });
      }
    }
  };

  return {
    open: openScript.runInNewContext(runtime),
    events,
    calls,
    state,
    visible
  };
}

// A missing model must not emit the success event or leave the 3D window visible.
{
  const runtime = createRuntime({ loadSucceeds: false });
  const result = await runtime.open();

  assert.equal(result, false, "A failed GLB load must make open() return false.");
  assert.equal(runtime.state.opened, false, "A failed model must not leave the engine open.");
  assert.equal(runtime.state.loaded, false, "A failed model must not be reported as loaded.");
  assert.equal(runtime.visible.value, false, "A failed model must hide the 3D window.");
  assert.equal(runtime.events.some(event => event.name === "opened"), false,
    "The opened success event must not fire after a failed GLB load.");
  assert.equal(runtime.events.some(event => event.name === "open-error"), true,
    "The caller must receive an explicit open-error event.");
  assert.ok(runtime.calls.some(call => call[0] === "stopRendering"),
    "The render loop must stop after an unsuccessful open.");
}

// A Three.js / scene initialization error must also fail closed.
{
  const runtime = createRuntime({ initializeError: new Error("Three.js unavailable") });
  const result = await runtime.open();

  assert.equal(result, false, "Scene initialization failure must make open() return false.");
  assert.equal(runtime.state.opened, false);
  assert.equal(runtime.visible.value, false);
  assert.equal(runtime.calls.some(call => call[0] === "setModel"), false,
    "The GLB loader must not run when scene initialization fails.");
  assert.equal(runtime.events.some(event => event.name === "opened"), false);
  assert.equal(runtime.events.some(event => event.name === "open-error"), true);
}

// Only a successfully loaded model may emit the success event.
{
  const runtime = createRuntime({ loadSucceeds: true });
  const result = await runtime.open("human");

  assert.equal(result, true, "A successfully loaded model must open normally.");
  assert.equal(runtime.state.opened, true);
  assert.equal(runtime.state.loaded, true);
  assert.equal(runtime.state.currentModelKey, "human");
  assert.equal(runtime.visible.value, true);
  assert.equal(runtime.events.filter(event => event.name === "opened").length, 1);
  assert.equal(runtime.events.some(event => event.name === "open-error"), false);
}

console.log("PASS Human3D.open returns false and hides the viewer after GLB or scene errors.");
console.log("PASS Human3D.open emits 'opened' only after a model has actually loaded.");
console.log("HalDo Human3D fail-closed regression: 3/3 scenarios passed.");
