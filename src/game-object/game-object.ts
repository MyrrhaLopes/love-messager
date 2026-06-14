import { Assets, Container, Point, Sprite } from "pixi.js";
import { GameObjectLayoutDef, SceneOrchestrator } from "../scenes/scenes";
import { app } from "../js/main";

type ObjectConfig = {
  textureUrl: string;
  onclick: (event: any) => void;
};
export type GameObjectLayout = {
  childs?: Partial<Record<AvailableGameObjects, GameObjectLayout>>;
  positions: {
    relative: {
      //if undefined, distanceVector relates to parent local coordinate
      objectRef?: AvailableGameObjects | "container";
      distanceVector: [number, number];
    };
    global?: [number, number];
  };
  textureModifiers?: {
    scale: number;
  };
};
export type GameObject = Record<string, ObjectConfig>;

const GAMEOBJECTS = {
  mailbox: {
    textureUrl:
      "https://png.pngtree.com/png-clipart/20250521/original/pngtree-classic-red-mailbox-illustration-for-communication-design-png-image_21051835.png",
    onclick: async () => {
      console.log("mailbox clicked");
    },
  },
  mailboxLetter: {
    textureUrl:
      "https://png.pngtree.com/png-vector/20250429/ourmid/pngtree-love-letter-in-pink-closed-envelope-with-red-heart-symbol-png-image_16009991.png",
    onclick(event) {
      const CO = new SceneOrchestrator(app, "mailboxInside").changeScene(
        "mailboxInside",
      );
    },
  },
  mailboxLetterFront: {
    textureUrl:
      "https://marketplace.canva.com/Gs7NM/MAG8WIGs7NM/1/tl/canva-illustration-of-an-open-envelope-with-letter-MAG8WIGs7NM.png",
    onclick(event) {
      console.log("teste");
    },
  },
} satisfies GameObject;

export type AvailableGameObjects = keyof typeof GAMEOBJECTS;

export class GameObjectOrchestrator {
  constructor(readonly container: Container) {}
  async populateContainer(
    objs: GameObjectLayoutDef,
    parent: Container = this.container,
    scopeRefs: Partial<Record<AvailableGameObjects, Container>> = {},
  ) {
    await this.populateLevel(objs, parent, scopeRefs);
  }

  private async populateLevel(
    levelObjects: GameObjectLayoutDef,
    parent: Container,
    scopeRefs: Partial<Record<AvailableGameObjects, Container>>,
  ) {
    // Pass 1:
    // create every sibling in this level first.
    // That lets later siblings resolve references to earlier ones.
    const createdRefs: Partial<Record<AvailableGameObjects, Container>> = {};

    for (const key of Object.keys(levelObjects) as AvailableGameObjects[]) {
      const layout = levelObjects[key];
      if (!layout) continue;

      const node = await this.createNode(key);
      parent.addChild(node);
      createdRefs[key] = node;
    }

    const refs = { ...scopeRefs, ...createdRefs };

    // Pass 2:
    // position the nodes, apply modifiers, then recurse into children.
    for (const key of Object.keys(levelObjects) as AvailableGameObjects[]) {
      const layout = levelObjects[key];
      // Container object created in the last loop
      const node = createdRefs[key];
      //node and layout are garanted to exist, only checking to satisfy compiler
      if (!layout || !node) continue;

      let callback = GAMEOBJECTS[key].onclick;
      node.eventMode = 'static'
      node.on('pointerdown',callback)
      this.applyPosition(node, layout, parent, refs);
      this.applyTextureModifiers(node, layout);

      if (layout.childs) {
        await this.populateLevel(layout.childs, node, refs);
      }
    }
  }

  private async createNode(key: AvailableGameObjects) {
    const asset = await Assets.load(GAMEOBJECTS[key].textureUrl);
    const sprite = new Sprite(asset);
    const node = new Container();

    node.addChild(sprite);
    return node;
  }

  private applyPosition(
    node: Container,
    layout: GameObjectLayout,
    parent: Container,
    refs: Partial<Record<AvailableGameObjects, Container>>,
  ) {
    const { relative, global } = layout.positions;

    if (global) {
      const [x, y] = global;
      // Convert the stage position into the current parent local space.
      const local = parent.toLocal(new Point(x, y), this.container);
      node.position.set(local.x, local.y);
      return;
    }

    const [dx, dy] = relative.distanceVector;
    const { objectRef } = relative;

    if (!objectRef || objectRef === "container") {
      node.position.set(dx, dy);
      return;
    }

    const anchor = refs[objectRef];
    if (!anchor) {
      node.position.set(dx, dy);
      return;
    }

    // Relative positions are resolved against the anchor node inside the same level.
    node.position.set(anchor.position.x + dx, anchor.position.y + dy);
  }

  private applyTextureModifiers(node: Container, layout: GameObjectLayout) {
    const scale = layout.textureModifiers?.scale;
    if (scale == null) return;

    const sprite = node.getChildAt(0);
    if (sprite instanceof Sprite) {
      sprite.scale.set(scale);
    }
  }
}
