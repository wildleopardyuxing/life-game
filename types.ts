
export enum Area {
  FOOD = '食物区',
  SAFETY = '安全区',
  BATTLE = '战斗区'
}

export enum WeatherType {
  GOOD = '好天气',
  BAD = '坏天气'
}

export enum CardType {
  ORGAN = '器官',
  ACTION = '行动'
}

export interface Card {
  id: string;
  name: string;
  type: CardType;
  description: string;
  effectValue?: number;
  rarity: 'Common' | 'Rare' | 'Epic';
}

export interface Weather {
  name: string;
  type: WeatherType;
  description: string;
  effect?: string;
}

export interface Player {
  id: number;
  name: string;
  level: number;
  energy: number;
  area: Area;
  isProtected: boolean;
  organSlotCount: number;
  hand: Card[];
  equippedOrgans: Card[];
}

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  round: number;
  weather: Weather | null;
  foodDeck: number[];
  logs: string[];
  winner: Player | null;
  turnStep: 'gather' | 'action' | 'duel' | 'end';
  movesThisRound: number;
  cardDeck: Card[];
}

export const LEVELS = [1, 2, 3, 4];
export const UPGRADE_COSTS: Record<number, number> = {
  1: 3, 2: 6, 3: 10
};
