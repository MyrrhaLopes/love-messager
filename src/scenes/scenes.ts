import { Application } from "pixi.js";
import {
  AvailableGameObjects,
  GameObjectLayout,
  GameObjectOrchestrator,
} from "../game-object/game-object";

type Scene = { alias: AvailableScenes; layout: SceneLayout };
export class SceneOrchestrator {
  private app: Application;
  //TODO: definir melhor forma de armazenar cena atual
  private _curScene: Scene;
  private _prevScene: Scene | null = null;
  private _initialScene: Scene;
  get prevScene(): Scene | null {
    return this._prevScene;
  }
  set prevScene(sceneAlias: AvailableScenes) {
    this._prevScene = {
      alias: sceneAlias,
      layout: APPSCENESREG[sceneAlias],
    };
  }
  get curScene(): Scene {
    return this._curScene;
  }
  set curScene(alias: AvailableScenes) {
    this._curScene = this.getSceneLayout(alias);
  }
  set initialScene(alias: AvailableScenes) {
    this._initialScene = this.getSceneLayout(alias);
  }
  get initialScene(): Scene {
    return this._initialScene;
  }
  constructor(pixiApp: Application, initialScene: AvailableScenes) {
    this.initialScene = initialScene;
    this.curScene = initialScene;
    this.app = pixiApp;
    this.changeScene(initialScene);
  }
  public getSceneLayout(alias: AvailableScenes): Scene {
    return { alias, layout: APPSCENESREG[alias] };
  }

  initiateObjects() {
    const GO = new GameObjectOrchestrator()
    const {
      layout: { objects: gameObjects },
    } = this.curScene;
    for (let gameObj of gameObjects) {
      GO.
    }
  }
  public async changeScene(incomingScene: AvailableScenes) {
    //TODO: improve logic for change to self to avoid start later
    // if (this.curScene.alias === incomingScene && this.prevScene?.alias !== null) {
    //   console.warn("Scene tried to change to itself");
    //   return;
    // }
    console.log("Starting to changeScene");
    this.prevScene = this.curScene.alias;
    this.curScene = incomingScene;
    const {
      layout: { objects: gameObjects },
    } = this.curScene;
    const GO = new GameObjectOrchestrator();
  }
}

type SceneLayout = {
  objects: Partial<Record<AvailableGameObjects, GameObjectLayout>>;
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
        positions: {
          relative: {
            objectRef: "stage",
            distanceVector: [0, 0],
          },
        },
      },
      mailboxLetter: {
        positions: {
          relative: {
            objectRef: "mailbox",
            distanceVector: [0, 20],
          },
        },
      },
    },
  },
} satisfies AppScenes;

type AvailableScenes = keyof typeof APPSCENESREG;
