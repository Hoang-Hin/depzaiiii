export const assetRoot = import.meta.env.BASE_URL + 'assets/';
export const mediaRoot = assetRoot + 'dishes/';
export const photoRoot = assetRoot + 'editorial/';

type Callout = { text: string; y: number; x?: number };
export type Dish = { id: string; zh: string; name: string; en: string; price: number; category: string; color: string; callouts: Callout[] };
export const dishes: Dish[] = [
  { id: 'beef-noodle', zh: '紅燒牛肉麵', name: 'Mì bò hồng thiêu', en: 'Braised beef noodles', price: 180, category: 'Món chính', color: '#f08753', callouts: [
    {text:'Hành, ngò & ớt',y:11},{text:'Bắp bò & gân hầm',y:30},{text:'Cải thìa & dưa chua',y:48},{text:'Sợi mì kéo tay',y:67},{text:'Nước dùng thảo mộc 24h',y:85}] },
  { id: 'xiao-long-bao', zh: '小籠包', name: 'Tiểu long bao', en: 'Soup dumplings', price: 120, category: 'Ăn nhẹ', color: '#e7cba7', callouts: [
    {text:'Gia vị & hành lá',y:15},{text:'Vỏ bánh mỏng',y:34},{text:'Nhân thịt heo',y:49},{text:'Nước súp nóng',y:66}] },
  { id: 'lu-rou-fan', zh: '滷肉飯', name: 'Cơm thịt kho', en: 'Braised pork rice', price: 85, category: 'Món chính', color: '#cc9c61', callouts: [
    {text:'Trứng kho',y:17},{text:'Dưa cải chua',y:31},{text:'Thịt heo kho',y:49},{text:'Cơm trắng',y:74}] },
  { id: 'bubble-tea', zh: '珍珠奶茶', name: 'Trà sữa trân châu', en: 'Pearl milk tea', price: 75, category: 'Đồ uống', color: '#d3a276', callouts: [
    {text:'Đá viên',y:13,x:55},{text:'Trà & sữa',y:32,x:55},{text:'Trân châu đường đen',y:51,x:55}] },
  { id: 'salt-pepper-chicken', zh: '鹽酥雞', name: 'Gà chiên muối tiêu', en: 'Salt & pepper chicken', price: 95, category: 'Ăn nhẹ', color: '#e8b25b', callouts: [
    {text:'Lá húng chiên',y:19},{text:'Muối tiêu & gia vị',y:34},{text:'Gà chiên giòn',y:55}] },
  { id: 'mango-ice', zh: '芒果冰', name: 'Đá bào xoài', en: 'Mango shaved ice', price: 110, category: 'Tráng miệng', color: '#ffce57', callouts: [
    {text:'Xoài mềm & sốt xoài',y:18},{text:'Xoài tươi cắt miếng',y:43},{text:'Đá bào & sữa',y:72}] },
];
export const categories = ['Tất cả','Món chính','Ăn nhẹ','Đồ uống','Tráng miệng'];
export const shot = (id: string, exploded = false) => mediaRoot + id + '/' + (exploded ? 'exploded.webp' : 'assembled.webp');
export const clip = (id: string, collapse = false) => mediaRoot + id + '/' + (collapse ? 'implode.mp4' : 'explode.mp4');
export const transition = (from: string, to: string) => mediaRoot + 'transitions/transition_' + from + '_to_' + to + '.mp4';

export type Ingredient = { id: string; name: string; img: string; price: number; x: number; y: number; w: number; z: number; group?: string };
type Vessel = { id: string; name: string; img: string; price: number; w?: number };
export type Recipe = { bases: Vessel[]; ingredients: Ingredient[]; title: string; dropHint: string };
const noodles = photoRoot + 'layers/';
const rice = mediaRoot + 'lu-rou-fan/ingredients/';
const buns = assetRoot + 'foods/xiaolongbao/parts/';
const ing = (folder: string, id: string, name: string, price: number, x: number, y: number, w: number, z: number, group?: string): Ingredient =>
  ({id,name,img:folder+id+'.webp',price,x,y,w,z,group});
export const recipes: Record<string, Recipe> = {
  'bubble-tea': {
    title:'Trà sữa trân châu', dropHint:'Chọn đường và đá',
    bases:[{id:'tea', name:'Trân châu đường đen', img:photoRoot+'bubble-tea.webp', price:75}],
    ingredients:[],
  },
  'beef-noodle': {
    title: 'Tô mì của bạn', dropHint: 'Thả nguyên liệu vào tô',
    bases: [
      {id:'hong-thieu',name:'Hồng thiêu',img:noodles+'broth-red-base.webp',price:90,w:82},
      {id:'thanh-don',name:'Thanh đôn',img:noodles+'broth-clear-base.webp',price:90,w:82},
      {id:'empty',name:'Tô trống',img:noodles+'bowl.webp',price:20,w:82},
    ],
    ingredients:[
      ing(noodles,'noodles','Mì kéo tay',35,38,51,39,20,'noodle'),
      ing(noodles,'noodle-knife','Mì dẹt',35,38,51,38,20,'noodle'),
      ing(noodles,'noodle-thin','Mì mảnh',35,38,51,38,20,'noodle'),
      ing(noodles,'beef-shank','Bắp bò',35,53,42,30,40),
      ing(noodles,'beef-tendon','Gân bò',45,65,55,23,41),
      ing(noodles,'beef-brisket','Nạm bò',45,57,64,25,40),
      ing(noodles,'greens','Cải thìa',10,69,47,21,30),
      ing(noodles,'egg','Trứng lòng đào',20,47,65,20,45),
      ing(noodles,'pickled','Dưa chua',10,33,61,18,32),
      ing(noodles,'scallion','Hành lá',5,53,32,15,53),
      ing(noodles,'cilantro','Ngò rí',5,45,37,12,54),
    ],
  },
  'lu-rou-fan': {
    title:'Tô cơm của bạn',dropHint:'Thả nguyên liệu vào tô',
    bases:[{id:'rice-bowl',name:'Tô gốm',img:rice+'bowl.webp',price:20,w:80}],
    ingredients:[
      ing(rice,'rice','Cơm trắng',20,50,52,64,20),
      ing(rice,'pork','Thịt heo kho',30,43,47,50,40,'pork'),
      ing(rice,'pork-belly','Ba chỉ kho',30,44,49,45,40,'pork'),
      ing(rice,'braised-mince','Thịt băm kho',25,44,47,45,40,'pork'),
      ing(rice,'egg','Trứng kho',10,66,36,26,45),
      ing(rice,'pickle','Dưa cải chua',5,67,58,25,32),
    ],
  },
  'xiao-long-bao': {
    title:'Xửng bánh của bạn',dropHint:'Thả nguyên liệu vào xửng',
    bases:[{id:'steamer',name:'Xửng tre',img:buns+'steamer.webp',price:20,w:80}],
    ingredients:[
      ing(buns,'liner','Giấy hấp',5,50,48,52,10),
      ing(buns,'wrapper','Vỏ bánh',15,40,48,32,20),
      ing(buns,'filling','Nhân thịt',25,57,44,28,30),
      ing(buns,'soup','Thạch nước súp',15,48,60,22,32),
      ing(buns,'dumplings','Tiểu long bao',75,50,45,65,40),
      ing(buns,'scallion','Hành lá',5,62,30,14,50),
    ],
  },
};
