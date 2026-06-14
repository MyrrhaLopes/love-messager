// uma cena vai conter uma lista de assets para carregar, seus respectivos sprites nas suas respectivas posições absolutas. Quando há uma mudança de cena, vai pré-carregar. Alguns desses sprites ativarão a mudança de cena.

import { Application, Assets, Sprite } from "pixi.js";
import { SceneOrchestrator } from "../scenes/scenes";

async function preLoad() {
  const assets = [
    {
      alias: "background",
      src: "https://pixijs.com/assets/tutorials/fish-pond/pond_background.jpg",
    },
    {
      alias: "mailbox",
      src: "https://png.pngtree.com/png-clipart/20250521/original/pngtree-classic-red-mailbox-illustration-for-communication-design-png-image_21051835.png",
    },
    {
      alias: "letter",
      src: "https://png.pngtree.com/png-vector/20250429/ourmid/pngtree-love-letter-in-pink-closed-envelope-with-red-heart-symbol-png-image_16009991.png",
    },
  ];
  await Assets.load(assets);
}
async function setUpScene(app: Application) {
  const SceneOrchestratorO = new SceneOrchestrator(app, "mailboxFront");
}

  export const app = new Application();
async function setUp() {
  await app.init({ background: "#85a9e0", resizeTo: window });
  setUpScene(app);
  document.body.appendChild(app.canvas);
}

(async () => {
  preLoad();
  setUp();
})();
