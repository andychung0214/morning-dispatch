export const slots = ['head', 'top', 'bottom', 'gloves', 'shoes', 'bag'] as const;
export type Slot = typeof slots[number];
export type Category = 'set' | Slot;
export type WardrobeTab = Category | 'bike';
export type Outfit = Record<Slot, StyleId>;
export const categories: Record<Category,string> = {
  set:'套裝', head:'頭部', top:'上衣', bottom:'下身', gloves:'手套', shoes:'鞋襪', bag:'背包'
};

export const bikePaints = {
  forest: { name:'森林綠', base:0x086044, light:0x28845c, swatch:'#12815a' },
  wine:   { name:'酒紅色', base:0x951d3e, light:0xc83e56, swatch:'#ae2347' },
  blue:   { name:'倫敦藍', base:0x15547e, light:0x348ab4, swatch:'#206e9c' },
  yellow: { name:'聰穎黃', base:0xffca09, light:0xffe44b, swatch:'#ffca09' }
} as const;
export type BikeColor = keyof typeof bikePaints;
export const bikeColors = Object.keys(bikePaints) as BikeColor[];
export const defaultBikeColor:BikeColor = 'forest';

export const styles = [
  { id:'classic', name:'森林車手', threshold:0, color:'#75c69f',
    head:'象牙白安全帽', top:'森林綠車衣', bottom:'競速車褲', gloves:'黑色車手手套', shoes:'白色卡鞋', bag:'皮革郵差包' },
  { id:'street', name:'街頭假日', threshold:500, color:'#ff9564',
    head:'復古棒球帽', top:'橘紅連帽衫', bottom:'藍色牛仔褲', gloves:'街頭手套', shoes:'帆布鞋', bag:'休閒背包' },
  { id:'suit', name:'紳士專送', threshold:2000, color:'#8dabff',
    head:'紳士禮帽', top:'海軍藍西裝', bottom:'西裝長褲', gloves:'紳士手套', shoes:'亮面皮鞋', bag:'公事包' },
  { id:'shiba', name:'柴犬快遞', threshold:4500, color:'#f3b573',
    head:'柴犬頭套', top:'柴犬毛衣', bottom:'捲尾毛褲', gloves:'柴犬肉球', shoes:'柴犬腳掌', bag:'柴犬小包' },
  { id:'space', name:'星際郵差', threshold:8000, color:'#b9deff',
    head:'太空頭盔', top:'銀白太空服', bottom:'太空長褲', gloves:'艙外手套', shoes:'登月靴', bag:'維生背包' },
  { id:'duck', name:'皇家鴨隊長', threshold:13000, color:'#ffdb47',
    head:'鴨王皇冠', top:'黃鴨羽衣', bottom:'鴨尾短褲', gloves:'小鴨翅膀', shoes:'橘色鴨掌', bag:'皇家鴨包' }
] as const;
export type Style = typeof styles[number];
export type StyleId = Style['id'];

export function setOf(id:StyleId):Outfit {
  return {head:id,top:id,bottom:id,gloves:id,shoes:id,bag:id};
}
export function equipped(outfit:Outfit,category:Category):StyleId | null {
  if (category!=='set') return outfit[category];
  return slots.every(key=>outfit[key]===outfit.head) ? outfit.head : null;
}
export function tryOn(base:Outfit, category:Category, id:StyleId): Outfit {
  return category==='set' ? setOf(id) : {...base,[category]:id};
}
export function level(points:number):number {
  return styles.filter(style=>style.threshold<=points).length;
}
export function available(outfit:Outfit,points:number):boolean {
  return slots.every(key=>styles.some(s=>s.id===outfit[key] && points>=s.threshold));
}
export interface Appearance { outfit:Outfit; bikeColor:BikeColor; }
export interface Collection extends Appearance { points:number; }

// 舊版只留下單趟最高分，以該分數作為首次累計的起點。
export function restoreCollection(value:Partial<Collection> & {best?: number}): Collection {
  const candidate=value.points ?? value.best ?? 0;
  const points=Number.isSafeInteger(candidate) && candidate>=0 ? candidate : 0;
  const outfit=setOf('classic');
  for (const key of slots) {
    const id=value.outfit?.[key];
    if (id && styles.some(s=>s.id===id && s.threshold<=points)) outfit[key]=id;
  }
  const bikeColor=bikeColors.find(id=>id===value.bikeColor) ?? defaultBikeColor;
  return {points,outfit,bikeColor};
}
