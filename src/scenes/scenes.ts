import { Application, Container } from "pixi.js";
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
    const GO = new GameObjectOrchestrator();
    const {
      layout: { objects: gameObjects },
    } = this.curScene;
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
    const container = new Container()
    const {
      layout: { objects: gameObjects },
    } = this.curScene;
    const GO = new GameObjectOrchestrator(container);
    GO.populateContainer(gameObjects,container)
    this.app.stage.addChild(container)
  }
}
export type GameObjectLayoutDef = Partial<Record<AvailableGameObjects, GameObjectLayout>>
type SceneLayout = {
  objects: GameObjectLayoutDef,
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
                distanceVector: [100, 20],
              },
            },
          },
        },
        positions: {
          relative: {
            objectRef: "container",
            distanceVector: [0, 0],
          },
        },
        textureModifiers:{
          scale: 0.5
        }
      },
    },
  },
  mailboxInside:{
    objects:{
      mailboxLetterFront:{

      }
    }
  }
} satisfies AppScenes;

type AvailableScenes = keyof typeof APPSCENESREG;
