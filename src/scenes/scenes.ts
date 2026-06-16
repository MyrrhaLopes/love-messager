import { Application, Container } from "pixi.js";
import {
  AvailableGameObjects,
  GameObjectLayout,
  GameObjectOrchestrator,
} from "../game-object/game-object";

type Scene = {
  alias: AvailableScenes;
  layout: SceneLayout;
  container: Container;
};
export class SceneOrchestrator {
  private static _instance: SceneOrchestrator | null = null;

  /**
   * Returns the singleton instance, creating it on the first call.
   * `pixiApp` and `initialScene` must be supplied on the first call.
   */
  static getInstance(
    pixiApp?: Application,
    initialScene?: AvailableScenes,
  ): SceneOrchestrator {
    if (!SceneOrchestrator._instance) {
      if (!pixiApp || !initialScene) {
        throw new Error(
          'SceneOrchestrator: pixiApp and initialScene are required on the first call to getInstance()'
        );
      }
      SceneOrchestrator._instance = new SceneOrchestrator(pixiApp, initialScene);
    }
    return SceneOrchestrator._instance;
  }

  private app: Application;
  private go!: GameObjectOrchestrator;
  private _curScene: Scene | null = null;
  private _prevScene: Scene | null = null;
  private _initialScene: Scene | null = null;
  get prevScene(): Scene | null {
    return this._prevScene;
  }
  set prevScene(sceneAlias: AvailableScenes | null) {
    if(sceneAlias){
    this._prevScene = this.getSceneLayout(sceneAlias)
    }
    return
  }
  get curScene(): Scene | null {
    return this._curScene;
  }
  set curScene(alias: AvailableScenes) {
    this._curScene = this.getSceneLayout(alias);
  }
  set initialScene(alias: AvailableScenes) {
    this._initialScene = this.getSceneLayout(alias);
  }
  get initialScene(): Scene | null {
    return this._initialScene;
  }
  private constructor(pixiApp: Application, initialScene: AvailableScenes) {
    this.initialScene = initialScene;
    this.curScene = initialScene;
    this.app = pixiApp;
    this.go = GameObjectOrchestrator.getInstance(this.curScene!.container);
    this.changeScene(initialScene);
  }
  public getSceneLayout(alias: AvailableScenes): Scene {
    let container = new Container();
    switch (alias) {
      case this.prevScene?.alias:
        if (this.prevScene?.container) {
          container = this.prevScene.container;
        }
        break;
      case this.curScene?.alias:
        if (this.curScene?.container) {
          container = this.curScene.container;
        }
        break;
      case this.initialScene?.alias: {
        if (this.initialScene?.container) {
          container = this.initialScene.container;
        }
      }
    }
    return { alias, layout: APPSCENESREG[alias], container: container };
  }

  public async changeScene(incomingScene: AvailableScenes) {
    console.log("Starting to changeScene");

    // Unload current scene if one exists
    if (this.curScene) {
      this.app.stage.removeChild(this.curScene.container);
      this.curScene.container.removeChildren();
      this.prevScene = this.curScene.alias;
    }

    // Switch to the incoming scene and populate it
    this.curScene = incomingScene;
    const { container, layout: { objects } } = this.curScene;

    await this.go.populateContainer(objects, container);
    this.app.stage.addChild(container);
  }
}
export type GameObjectLayoutDef = Partial<
  Record<AvailableGameObjects, GameObjectLayout>
>;
type SceneLayout = {
  objects: GameObjectLayoutDef;
  background?: string | BackgroudConfig;
};
type BackgroudConfig = {
  /* TODO: pesquisar parallax no Pixi.js */
};
type AppScenes = Record<string, SceneLayout>;
const APPSCENESREG = {
  mailboxFront: {
    objects: {
      mailbox: {
        childs: {
          mailboxLetter: {
            positions: {
              relative: {
                // Center the letter over the mailbox, with a small upward nudge
                align: { horizontal: 'center', vertical: 'center' },
                distanceVector: [0, -10],
              },
            },
            textureModifiers: {
              scale: { mobile: 0.12, tablet: 0.16, desktop: 0.5 },
            },
          },
        },
        positions: {
          relative: {
            // Center the mailbox on screen
            objectRef: 'container',
            align: { horizontal: 'center', vertical: 'center' },
          },
        },
        textureModifiers: {
          scale: { mobile: 0.25, tablet: 0.38, desktop: 0.5 },
        },
      },
    },
  },
  mailboxInside: {
    objects: {
      mailboxLetterFront: {
        positions: {
          relative: {
            // Center the open letter on screen
            objectRef: 'container',
            align: { horizontal: 'center', vertical: 'center' },
          },
        },
        textureModifiers: {
          scale: { mobile: 0.45, tablet: 0.62, desktop: 0.8 },
        },
      },
    },
  },
} satisfies AppScenes;

type AvailableScenes = keyof typeof APPSCENESREG;
