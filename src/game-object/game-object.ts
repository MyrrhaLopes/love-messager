import { Assets, Container, Point, Sprite } from "pixi.js";
import { GameObjectLayoutDef } from "../scenes/scenes";

type ObjectConfig = {
  textureUrl: string;
  onclick: (event: "changeScene") => void;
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
    onclick: async () => {},
  },
  mailboxLetter: {
    textureUrl:
      "https://png.pngtree.com/png-vector/20250429/ourmid/pngtree-love-letter-in-pink-closed-envelope-with-red-heart-symbol-png-image_16009991.png",
    onclick(event) {},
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

    console.log('Starting to populate container')
    const createdRefs: Partial<Record<AvailableGameObjects, Container>> = {};

    for (const key of Object.keys(objs) as AvailableGameObjects[]) {
      const objLayout = objs[key];
      if (!objLayout) continue;
      const asset = await Assets.load(GAMEOBJECTS[key].textureUrl);
      const sprite = new Sprite(asset);
      const node = new Container();

      node.addChild(sprite);
      parent.addChild(node);
      createdRefs[key] = node;
    }

    const refs = { ...scopeRefs, ...createdRefs };

    for (const key of Object.keys(objs) as AvailableGameObjects[]) {
      const objLayout = objs[key];
      const node = createdRefs[key];
      if (!objLayout || !node) continue;

      this.applyPosition(node, objLayout, parent, refs);
      this.applyTextureModifiers(node, objLayout);

      if (objLayout.childs) {
        await this.populateContainer(objLayout.childs, node, refs);
      }
    }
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
