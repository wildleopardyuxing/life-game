
import { Weather, WeatherType, Area, Card, CardType } from './types';

export const WEATHER_CARDS: Weather[] = [
  { name: '晴天', type: WeatherType.GOOD, description: '食物区补至10张，无负面效果。' },
  { name: '阴雨', type: WeatherType.GOOD, description: '食物区补至10张，无负面效果。' },
  { name: '大雪', type: WeatherType.BAD, description: '全员扣1能量，禁换区。' },
  { name: '大雨', type: WeatherType.BAD, description: '全员扣1能量，禁换区。' },
  { name: '低温', type: WeatherType.BAD, description: '升级多花1点能量。' },
  { name: '高温', type: WeatherType.BAD, description: '升级多花1点能量。' },
  { name: '冰雹', type: WeatherType.BAD, description: '全员扣1能量，禁换区。' },
  { name: '霜冻', type: WeatherType.BAD, description: '攻击者败则多交1能量。' },
];

export const ORGAN_CARDS: Card[] = [
  { id: 'o1', name: '锐利爪刃', type: CardType.ORGAN, description: '决斗获胜时多掠夺2点能量', rarity: 'Common' },
  { id: 'o2', name: '厚实甲壳', type: CardType.ORGAN, description: '防御失败时少损失1点能量', rarity: 'Common' },
  { id: 'o3', name: '高效胃袋', type: CardType.ORGAN, description: '每次采集额外获得1点能量', rarity: 'Rare' },
  { id: 'o4', name: '感应须须', type: CardType.ORGAN, description: '可以观察食物堆的前两张', rarity: 'Rare' },
  { id: 'o5', name: '喷射腺体', type: CardType.ORGAN, description: '坏天气也能强制切换一次区域', rarity: 'Epic' },
  { id: 'o6', name: '复生细胞', type: CardType.ORGAN, description: '战败后保留当前等级不退化', rarity: 'Epic' },
];

export const INITIAL_FOOD_DECK = [
  ...Array(20).fill(1),
  ...Array(15).fill(2),
  ...Array(5).fill(3)
];

export const AREA_COLORS: Record<Area, string> = {
  [Area.FOOD]: 'bg-emerald-900/40 border-emerald-500/50',
  [Area.SAFETY]: 'bg-sky-900/40 border-sky-500/50',
  [Area.BATTLE]: 'bg-rose-900/40 border-rose-500/50',
};
