// Each sheet contains six rows of six individually selectable stickers.
window.MenuArt = (() => {
  const sheets = {
    cats: ['伙伴', `炒饭猫 番茄兔 上菜熊 面包猫 奶茶熊猫 松饼小狗
      接单猫 送餐兔 汤锅仓鼠 气球猫 抱星熊 礼物鸡
      爱心猫 寄信兔 写字熊 侦探猫 采购浣熊 修理兔
      煎饼兔 洗碗猫 揉面熊 冰淇淋企鹅 奶酪鼠 吃面鸭
      吐司柯基 寿司狐狸 蜜桃猫 草莓熊 煲汤兔 蛋糕小狗
      围裙猫 撑伞兔 苹果刺猬 茶杯熊 枕星猫 兔猫依偎`],
    food: ['小馆', `番茄炒蛋 蜜汁鸡翅 麻酱麻辣烫 蛋包饭 可乐鸡翅 蒜蓉油麦菜
      红烧排骨 滑蛋牛肉饭 番茄肥牛锅 玉米排骨汤 紫菜蛋花汤 菌菇豆腐汤
      麻辣烫 脆皮炸鸡 小笼包 酸菜鱼 牛肉披萨 烧腊饭
      芋泥波波 杨枝甘露 抹茶巴斯克 草莓大福 羊肉串 葱油拌面
      芝士火鸡面 肩颈按摩 电影之夜 抱抱 爱心厨师帽 电饭煲
      野餐篮 爱心煎锅 热汤锅 外卖车 草莓芭菲 晚安月亮`],
    fruit: ['果蔬', `草莓 樱桃 蜜桃 苹果 梨 橘子
      柠檬 西瓜 葡萄 菠萝 猕猴桃 石榴
      芒果 香蕉 蓝莓 牛油果 火龙果 木瓜
      胡萝卜 番茄 西兰花 小白菜 茄子 玉米
      蒜头 小葱 辣椒 香菇 黄椒 南瓜
      豌豆 水萝卜 黄瓜 洋葱 生姜 红薯`],
    sweet: ['甜点', `草莓蛋糕 焦糖布丁 蛋挞 爱心马卡龙 提拉米苏 华夫饼
      甜甜圈 樱桃甜筒 蓝莓冰棒 草莓卷 小熊饼干 柠檬派
      可颂 小猫吐司 碱水结 法棍 贝果 肉桂卷
      草莓牛奶 柠檬水 草莓汽水 冰咖啡 蜜桃茶 蓝色冰沙
      花茶壶 摩卡壶 拉花咖啡 抹茶 热可可 蜂蜜
      三色团子 鲷鱼烧 月饼 冰糖葫芦 汤圆 樱花冻`],
    love: ['约会', `情书 郁金香 蝴蝶结 礼盒 红心 丝带樱桃
      纸飞机 漂流瓶 丘比特之箭 玫瑰花束 邮筒 钢笔
      同心锁 金钥匙 对戒 爱心墨镜 巧克力 编织手链
      拍立得 山景照片 单车 野餐毯 帐篷 敞篷车
      花洒 雏菊盆栽 四叶草 向日葵 蝴蝶 瓢虫
      信鸽 依偎的鸟 天鹅 粉雨伞 心形气球 相恋的云`],
    kitchen: ['厨房', `搅拌机 厨师帽 格纹围裙 隔热手套 擀面杖 打蛋器
      煎锅 菜板 汤勺 水壶 炖锅 锅铲
      番茄钟 木勺 筷筒 酱油 调料罐 橄榄油
      食谱 购物袋 冰箱 烤箱 吐司机 厨房秤
      拉面 煎蛋 饭团 黄油 鲜虾寿司 包子
      刀叉 餐盘盖 蒸笼 打包盒 餐铃 格纹餐巾`],
    sky: ['奇遇', `流星 水晶球 月牙 星星魔杖 紫水晶 星尘瓶
      太阳 彩虹 雨云 闪电 雪花 银河
      土星 火箭 宇航兔 飞碟 望远镜 地球
      星形饼干 许愿券 千纸鹤 魔法书 宝箱 星星钢笔
      灯塔 帆船 鲸鱼 珍珠 海星 海浪瓶
      摩天轮 旋转木马 热气球 马戏团 孔明灯 萤火虫`],
  };
  const groups = Object.keys(sheets);
  const names = Object.fromEntries(groups.map(key => [key, sheets[key][1].split(/\s+/)]));
  const storageKey = 'love_menu_cover_v1';
  const dialog = document.getElementById('stickerBook');
  const tabs = document.getElementById('stickerTabs');
  const grid = document.getElementById('stickerGrid');
  const cover = document.getElementById('coverArt');
  let selected = localStorage.getItem(storageKey) || '';
  if (!groups.some(key => names[key].includes(selected))) selected = '炒饭猫';

  function tile(key, index) {
    const position = (index % 6) * 20 + '% ' + Math.floor(index / 6) * 20 + '%';
    return `<span class="paint" aria-hidden="true" style="background-image:url('./assets/stickers/${key}.webp');background-position:${position}"></span>`;
  }

  function refreshCover() {
    const key = groups.find(k => names[k].includes(selected));
    cover.innerHTML = tile(key, names[key].indexOf(selected));
    document.getElementById('coverButton').setAttribute('aria-label', '推推美食，换贴纸，当前为' + selected);
    return key;
  }

  function showGroup(key) {
    for (const btn of tabs.children) btn.setAttribute('aria-pressed', btn.value === key);
    grid.innerHTML = names[key].map((name, i) =>
      `<button type="button" value="${i}" aria-label="${name}" title="${name}" aria-pressed="${name === selected}">${tile(key, i)}</button>`
    ).join('');
    grid.scrollTop = 0;
    grid.dataset.group = key;
  }

  tabs.innerHTML = groups.map(k => `<button type="button" value="${k}">${sheets[k][0]}</button>`).join('');
  tabs.addEventListener('click', e => {
    if (e.target.matches('button')) showGroup(e.target.value);
  });
  grid.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    selected = names[grid.dataset.group][btn.value];
    localStorage.setItem(storageKey, selected);
    refreshCover();
    dialog.close();
  });
  document.getElementById('coverButton').addEventListener('click', () => {
    showGroup(refreshCover());
    dialog.showModal();
    grid.querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest' });
  });
  document.getElementById('closeBook').onclick = () => dialog.close();
  refreshCover();
  document.querySelectorAll('[data-paint]').forEach(el => {
    const [key, index] = el.dataset.paint.split('-');
    el.innerHTML = tile(key, Number(index));
  });
  const borders = {
    menu: ['cats-3', 'food-21', 'cats-1', 'food-30', 'cats-4', 'food-14'],
    orders: ['cats-7', 'sweet-13', 'cats-24', 'sweet-20', 'cats-16', 'sweet-5'],
    gacha: ['sky-0', 'sky-12', 'sky-5', 'sky-2', 'sky-14', 'sky-20'],
    wishes: ['love-0', 'love-28', 'love-1', 'love-2', 'love-10', 'love-31'],
    settings: ['fruit-0', 'cats-26', 'fruit-32', 'fruit-8', 'fruit-6', 'cats-32'],
    kitchen: ['kitchen-2', 'kitchen-12', 'kitchen-21', 'kitchen-0', 'kitchen-19', 'kitchen-34'],
  };
  function decorate(page) {
    document.querySelector('.table-art').innerHTML = borders[page].map(id => {
      const [key, index] = id.split('-');
      return '<i>' + tile(key, Number(index)) + '</i>';
    }).join('');
  }
  document.getElementById('paintCount').textContent = groups.length * 36 + ' 张';
  decorate('menu');
  return { tile, decorate };
})();