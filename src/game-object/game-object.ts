import { Assets, Container, Point, Sprite } from "pixi.js";
import { GameObjectLayoutDef, SceneOrchestrator } from "../scenes/scenes";
import { app } from "../js/main";

type GameObjectEvent = 'pointerdown';
type DeviceType = 'mobile' | 'tablet' | 'desktop';
type HorizontalAlign = 'left' | 'center' | 'right';
type VerticalAlign = 'top' | 'center' | 'bottom';

/** Returns the current device category based on viewport width. */
function getDeviceType(): DeviceType {
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}
/**
 * The gameObject alias and necessary properties
 * */
export type GameObject = Record<string, ObjectConfig>;
type ObjectConfig = {
  textureUrl: string;
  eventListeners?: Record<GameObjectEvent,(event:any,payload:any)=>void>
};
/**
 * The layout/state of a game object within a scene.
 */
export type GameObjectLayout = {
  childs?: Partial<Record<AvailableGameObjects, GameObjectLayout>>;
  positions: {
    relative: {
      /**
       * Reference for positioning.
       * - Omit → relative to the immediate parent container bounds.
       * - `"container"` → relative to the screen (window) bounds.
       * - An object key → relative to that sibling/ancestor node's bounds.
       */
      objectRef?: AvailableGameObjects | 'container';
      /** Pixel offset applied after alignment. Defaults to [0, 0]. */
      distanceVector?: [number, number];
      /** Semantic alignment within the reference bounds. */
      align?: {
        horizontal?: HorizontalAlign;
        vertical?: VerticalAlign;
      };
    };
    global?: [number, number];
  };
  textureModifiers?: {
    /**
     * A flat scale number, or per-device overrides.
     * Breakpoints: mobile < 768px, tablet < 1024px, desktop ≥ 1024px.
     */
    scale: number | Partial<Record<DeviceType, number>>;
  };
};

/**
 * The available Game Objects, with their default texture images and event listeners
 **/

const GAMEOBJECTS = {
  mailbox: {
    textureUrl:
      "https://png.pngtree.com/png-clipart/20250521/original/pngtree-classic-red-mailbox-illustration-for-communication-design-png-image_21051835.png",
   eventListeners:{
      "pointerdown": async () => {
      console.log("mailbox clicked");
    },
   }
  },
  mailboxLetter: {
    textureUrl:
      "https://png.pngtree.com/png-vector/20250429/ourmid/pngtree-love-letter-in-pink-closed-envelope-with-red-heart-symbol-png-image_16009991.png",
    
    eventListeners:{
      pointerdown(e,p){
        SceneOrchestrator.getInstance().changeScene('mailboxInside');
      }
    }
  },
  mailboxLetterFront: {
    textureUrl:
      "https://marketplace.canva.com/Gs7NM/MAG8WIGs7NM/1/tl/canva-illustration-of-an-open-envelope-with-letter-MAG8WIGs7NM.png",
    eventListeners: {
      pointerdown(event) {
        console.log("teste");
      },
    },
  },
} satisfies GameObject;

export type AvailableGameObjects = keyof typeof GAMEOBJECTS;

export class GameObjectOrchestrator {
  private static _instance: GameObjectOrchestrator | null = null;

  /**
   * Returns the singleton instance, creating it on the first call.
   * A `container` must be supplied on the first call.
   */
  static getInstance(container?: Container): GameObjectOrchestrator {
    if (!GameObjectOrchestrator._instance) {
      if (!container) {
        throw new Error(
          'GameObjectOrchestrator: a container is required on the first call to getInstance()'
        );
      }
      GameObjectOrchestrator._instance = new GameObjectOrchestrator(container);
    }
    return GameObjectOrchestrator._instance;
  }

  private constructor(readonly container: Container) {}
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

      node.eventMode = 'static';
      const listeners = (GAMEOBJECTS[key] as ObjectConfig).eventListeners;
      if (listeners) {
        for (const [event, callback] of Object.entries(listeners)) {
          node.on(event as GameObjectEvent, callback);
        }
      }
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

    const { distanceVector = [0, 0], objectRef, align } = relative;
    const [dx, dy] = distanceVector;

    // Resolve the reference box (origin + dimensions) to align against.
    let refX: number, refY: number, refW: number, refH: number;

    if (objectRef === 'container') {
      // Screen-relative: use the full viewport.
      refX = 0; refY = 0;
      refW = window.innerWidth;
      refH = window.innerHeight;
    } else if (!objectRef) {
      // Parent-relative: use the parent container's bounds.
      refX = 0; refY = 0;
      refW = parent.width  || window.innerWidth;
      refH = parent.height || window.innerHeight;
    } else {
      // Anchor-relative: use a sibling/ancestor node's position + bounds.
      const anchor = refs[objectRef];
      if (!anchor) {
        node.position.set(dx, dy);
        return;
      }
      refX = anchor.position.x;
      refY = anchor.position.y;
      refW = anchor.width;
      refH = anchor.height;
    }

    let x = refX;
    let y = refY;

    // Apply semantic horizontal alignment within the reference bounds.
    if (align?.horizontal) {
      switch (align.horizontal) {
        case 'center': x += (refW - node.width)  / 2; break;
        case 'right':  x +=  refW - node.width;       break;
        case 'left': /* x = refX — already set */      break;
      }
    }

    // Apply semantic vertical alignment within the reference bounds.
    if (align?.vertical) {
      switch (align.vertical) {
        case 'center': y += (refH - node.height) / 2; break;
        case 'bottom': y +=  refH - node.height;      break;
        case 'top': /* y = refY — already set */       break;
      }
    }

    node.position.set(x + dx, y + dy);
  }

  private applyTextureModifiers(node: Container, layout: GameObjectLayout) {
    const scaleDef = layout.textureModifiers?.scale;
    if (scaleDef == null) return;

    // Resolve flat number or per-device record.
    let scale: number;
    if (typeof scaleDef === 'number') {
      scale = scaleDef;
    } else {
      const device = getDeviceType();
      // Fall back through the chain if the exact device key is absent.
      scale = scaleDef[device] ?? scaleDef.desktop ?? scaleDef.tablet ?? scaleDef.mobile ?? 1;
    }

    const sprite = node.getChildAt(0);
    if (sprite instanceof Sprite) {
      sprite.scale.set(scale);
    }
  }
}
