// Curated starter menu with reserved slots for homemade dishes, takeout favorites, and romantic perks.
window.MENU_CATEGORIES = [
  '招牌必点',
  '我做的菜',
  '暖胃汤羹',
  '常点外卖',
  '奶茶甜品',
  '深夜夜宵',
  '浪漫彩蛋',
];

window.DEFAULT_STORE_CONFIG = {
  store_name: '专属私房小馆',
  table_label: '01 号桌',
  welcome_note: '全场终身免单，想吃什么直接点',
};

window.getDishStars = function (dish) {
  if (dish && (dish.stars === 3 || dish.stars === 4 || dish.stars === 5)) {
    return dish.stars;
  }
  const p = String((dish && dish.love_price) || '');
  const numMatch = p.match(/\d+(\.\d+)?/);
  const num = numMatch ? Number(numMatch[0]) : 0;
  if (/×\s*[2-9]|永久/.test(p) || (/[¥￥]/.test(p) && num >= 50)) return 5;
  if (/亲亲|抱抱/.test(p) || (/[¥￥]/.test(p) && num >= 25)) return 4;
  return 3;
};

window.DISH_SPEC_PRESETS = {
  hot: [
    { name: '辣度', options: ['不辣', '微辣', '中辣'] },
    { name: '忌口', options: ['正常', '免葱', '免香菜', '少油'] },
  ],
  mild: [
    { name: '口味', options: ['家常', '偏清淡', '偏浓郁'] },
    { name: '忌口', options: ['正常', '免葱', '免蒜', '少盐'] },
  ],
  drink: [
    { name: '甜度', options: ['三分糖', '五分糖', '七分糖', '无糖'] },
    { name: '冰度', options: ['少冰', '去冰', '温热'] },
  ],
  dessert: [
    { name: '配料', options: ['原味', '多果肉', '少甜'] },
  ],
  perk: [
    { name: '预约方式', options: ['随时兑现', '今晚兑现', '周末兑现'] },
  ],
};

const DISH_SPECS = window.DISH_SPEC_PRESETS;

window.DEFAULT_MENU_ITEMS = [
  // 招牌必点 (3)
  { id: 'feat-1', name: '招牌番茄炒蛋', category: '招牌必点', source_type: 'homemade', description: '', love_price: '抱抱 ×1', stars: 4, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 1 },
  { id: 'feat-2', name: '可乐鸡翅（收汁版）', category: '招牌必点', source_type: 'homemade', description: '', love_price: '亲亲 ×1', stars: 4, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 2 },
  { id: 'feat-3', name: '招牌麻辣烫（加麻酱）', category: '招牌必点', source_type: 'takeout', description: '', love_price: '夸夸 ×1', stars: 4, image_url: '', specs: DISH_SPECS.hot, is_available: true, sort_order: 3 },

  // 我做的菜 (6)
  { id: 'home-1', name: '番茄炒蛋', category: '我做的菜', source_type: 'homemade', description: '', love_price: '抱抱 ×1', stars: 4, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 10 },
  { id: 'home-2', name: '可乐鸡翅', category: '我做的菜', source_type: 'homemade', description: '', love_price: '亲亲 ×1', stars: 4, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 11 },
  { id: 'home-3', name: '蒜蓉油麦菜', category: '我做的菜', source_type: 'homemade', description: '', love_price: '免单', stars: 3, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 12 },
  { id: 'home-4', name: '红烧排骨', category: '我做的菜', source_type: 'homemade', description: '', love_price: '亲亲 ×2', stars: 5, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 13 },
  { id: 'home-5', name: '滑蛋牛肉饭', category: '我做的菜', source_type: 'homemade', description: '', love_price: '抱抱 ×1', stars: 4, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 14 },
  { id: 'home-6', name: '番茄肥牛锅', category: '我做的菜', source_type: 'homemade', description: '', love_price: '亲亲 ×2', stars: 5, image_url: '', specs: DISH_SPECS.hot, is_available: true, sort_order: 15 },

  // 暖胃汤羹 (3)
  { id: 'soup-1', name: '玉米排骨汤', category: '暖胃汤羹', source_type: 'homemade', description: '', love_price: '抱抱 ×1', stars: 4, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 20 },
  { id: 'soup-2', name: '紫菜蛋花汤', category: '暖胃汤羹', source_type: 'homemade', description: '', love_price: '免单', stars: 3, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 21 },
  { id: 'soup-3', name: '菌菇豆腐汤', category: '暖胃汤羹', source_type: 'homemade', description: '', love_price: '免单', stars: 3, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 22 },

  // 常点外卖 (6)
  { id: 'take-1', name: '招牌麻辣烫', category: '常点外卖', source_type: 'takeout', description: '', love_price: '夸夸 ×1', stars: 3, image_url: '', specs: DISH_SPECS.hot, is_available: true, sort_order: 30 },
  { id: 'take-2', name: '脆皮炸鸡双拼', category: '常点外卖', source_type: 'takeout', description: '', love_price: '抱抱 ×1', stars: 4, image_url: '', specs: DISH_SPECS.hot, is_available: true, sort_order: 31 },
  { id: 'take-3', name: '鲜肉小笼包', category: '常点外卖', source_type: 'takeout', description: '', love_price: '免单', stars: 3, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 32 },
  { id: 'take-4', name: '酸菜鱼单人餐', category: '常点外卖', source_type: 'takeout', description: '', love_price: '亲亲 ×2', stars: 5, image_url: '', specs: DISH_SPECS.hot, is_available: true, sort_order: 33 },
  { id: 'take-5', name: '现烤牛肉披萨', category: '常点外卖', source_type: 'takeout', description: '', love_price: '抱抱 ×2', stars: 5, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 34 },
  { id: 'take-6', name: '广式烧腊双拼饭', category: '常点外卖', source_type: 'takeout', description: '', love_price: '免单', stars: 3, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 35 },

  // 奶茶甜品 (4)
  { id: 'drink-1', name: '芋泥波波奶茶', category: '奶茶甜品', source_type: 'takeout', description: '', love_price: '免单', stars: 3, image_url: '', specs: DISH_SPECS.drink, is_available: true, sort_order: 40 },
  { id: 'drink-2', name: '杨枝甘露', category: '奶茶甜品', source_type: 'takeout', description: '', love_price: '免单', stars: 3, image_url: '', specs: DISH_SPECS.drink, is_available: true, sort_order: 41 },
  { id: 'drink-3', name: '抹茶生巧巴斯克', category: '奶茶甜品', source_type: 'takeout', description: '', love_price: '亲亲 ×1', stars: 4, image_url: '', specs: DISH_SPECS.dessert, is_available: true, sort_order: 42 },
  { id: 'drink-4', name: '草莓大福', category: '奶茶甜品', source_type: 'takeout', description: '', love_price: '抱抱 ×1', stars: 4, image_url: '', specs: DISH_SPECS.dessert, is_available: true, sort_order: 43 },

  // 深夜夜宵 (3)
  { id: 'night-1', name: '炭烤羊肉串拼盘', category: '深夜夜宵', source_type: 'takeout', description: '', love_price: '抱抱 ×2', stars: 5, image_url: '', specs: DISH_SPECS.hot, is_available: true, sort_order: 50 },
  { id: 'night-2', name: '葱油拌面加煎蛋', category: '深夜夜宵', source_type: 'homemade', description: '', love_price: '免单', stars: 3, image_url: '', specs: DISH_SPECS.mild, is_available: true, sort_order: 51 },
  { id: 'night-3', name: '芝士火鸡面', category: '深夜夜宵', source_type: 'homemade', description: '', love_price: '夸夸 ×1', stars: 3, image_url: '', specs: DISH_SPECS.hot, is_available: true, sort_order: 52 },

  // 浪漫彩蛋 (3)
  { id: 'perk-1', name: '15分钟肩颈按摩', category: '浪漫彩蛋', source_type: 'perk', description: '', love_price: '永久有效', stars: 5, image_url: '', specs: DISH_SPECS.perk, is_available: true, sort_order: 60 },
  { id: 'perk-2', name: '今晚一起看电影', category: '浪漫彩蛋', source_type: 'perk', description: '', love_price: '抱抱 ×1', stars: 4, image_url: '', specs: DISH_SPECS.perk, is_available: true, sort_order: 61 },
  { id: 'perk-3', name: '无条件抱抱一次', category: '浪漫彩蛋', source_type: 'perk', description: '', love_price: '永久有效', stars: 5, image_url: '', specs: DISH_SPECS.perk, is_available: true, sort_order: 62 },
];
