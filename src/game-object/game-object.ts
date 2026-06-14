import { Assets, Container, Sprite } from "pixi.js";

type ObjectConfig = {
  textureUrl: string;
  onclick: (event: "changeScene") => void;
};
export type GameObjectLayout = {
  childs?: Partial<Record<AvailableGameObjects, GameObjectLayout>>;
  positions: {
    relative: {
      //if undefined, distanceVector relates to parent local coordinate
      objectRef?: AvailableGameObjects | "stage";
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
  async createObjects(
    objs: Partial<Record<AvailableGameObjects, GameObjectLayout>>,
  ) {
    for (const alias of Object.keys(objs) as Array<AvailableGameObjects>) {
      let obj = GAMEOBJECTS[alias];
      let asset = await Assets.load(obj.textureUrl);
      let sprite = new Sprite(asset);
      if (objs[alias]) {
      }
      this.container.addChild(sprite);
    }
  }
}
