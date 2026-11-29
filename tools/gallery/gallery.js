async function loadSources() {
  try {
    const response = await fetch("nodebpy/index.json", {cache: "no-cache"});
    const rows = await response.json();
    return new Map(rows.map(([file, type, name, hash]) => [JSON.stringify([file, type, name]), hash]));
  } catch {
    return new Map();
  }
}

// Type icons (Blender icons by @jenzdrich, CC-BY-SA 4.0, via blender-doc-icons).
const KINDS = {
  GeometryNodeTree: ["geometry_nodes", "Geometry Nodes"],
  ShaderNodeTree: ["node_material", "Shader Nodes"],
  CompositorNodeTree: ["node_compositing", "Compositor Nodes"],
  CompositorStrip: ["seq_sequencer", "VSE Compositor Strip"],
  StripModifier: ["seq_strip_modifier", "VSE Strip Modifier"],
  NODETREE: ["nodetree", "Node Group"],
  MATERIAL: ["material", "Material"],
  OBJECT: ["object_data", "Object"],
  COLLECTION: ["outliner_collection", "Collection"],
  SCENE: ["scene_data", "Scene (drop into the VSE as a Scene strip)"],
};

async function loadKinds() {
  try {
    const response = await fetch("nodebpy/kinds.json", {cache: "no-cache"});
    const rows = await response.json();
    return new Map(rows.map(([file, type, name, kind]) => [JSON.stringify([file, type, name]), kind]));
  } catch {
    return new Map();
  }
}

// The VSE kinds share one catalog, so they also get spelled out under the name.
function kindNote(kind) {
  return {CompositorStrip: "Compositor Strip", StripModifier: "Strip Modifier", SCENE: "Scene Strip"}[kind] || "";
}

function addKindIcon(label, kind) {
  // An unknown kind (e.g. a newer kinds.json than this script) still gets a generic icon.
  const entry = KINDS[kind] || (kind && kind.endsWith("NodeTree") ? KINDS.NODETREE : null);
  if (!entry) return;
  const icon = document.createElement("span");
  icon.className = "kind";
  icon.style.setProperty("--icon", `url("icons/${entry[0]}.svg")`);
  icon.title = entry[1];
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", entry[1]);
  label.prepend(icon);
}

function addSourceControls(card, name, hash) {
  const base = "nodebpy/" + hash;
  const dialog = document.querySelector("#source-dialog");
  const menu = document.querySelector("#source-menu");
  const copy = document.createElement("button");
  copy.textContent = "Copy nodebpy";
  copy.title = "Copy Python source. Right-click to view code.";
  function preview() {
    document.querySelector("#source-title").textContent = name;
    dialog.querySelector("iframe").src = base + ".html";
    dialog.showModal();
  }
  copy.onclick = async () => {
    const source = fetch(base + ".py").then(async response => {
      if (!response.ok) throw new Error("Source unavailable");
      return new Blob([await response.text()], {type: "text/plain"});
    });
    try {
      if (window.ClipboardItem && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({"text/plain": source})]);
      } else {
        await navigator.clipboard.writeText(await (await source).text());
      }
      copy.textContent = "Copied";
    } catch {
      source.catch(() => {});
      copy.textContent = "Copy failed";
      preview();
    }
    setTimeout(() => { copy.textContent = "Copy nodebpy"; }, 1800);
  };
  card.append(copy);
  card.oncontextmenu = event => {
    event.preventDefault();
    menu.showPopover();
    const rect = copy.getBoundingClientRect();
    menu.style.left = Math.min(event.clientX || rect.left, innerWidth - menu.offsetWidth) + "px";
    menu.style.top = Math.min(event.clientY || rect.bottom, innerHeight - menu.offsetHeight) + "px";
    menu.onclick = () => { menu.hidePopover(); preview(); };
    menu.focus();
  };
}
