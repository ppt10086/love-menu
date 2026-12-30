// Pure-food sticker sheets (up to 6x6 per atlas; sweet holds 34 items).
window.MenuArt = (() => {
  const sheets = {
    food: ['小馆', `番茄炒蛋 蜜汁鸡翅 麻酱麻辣烫 蛋包饭 可乐鸡翅 蒜蓉油麦菜
      红烧排骨 滑蛋牛肉饭 番茄肥牛锅 玉米排骨汤 紫菜蛋花汤 菌菇豆腐汤
      麻辣烫 脆皮炸鸡 小笼包 酸菜鱼 牛肉披萨 烧腊饭
      芋泥波波 杨枝甘露 抹茶巴斯克 草莓大福 羊肉串 葱油拌面
      芝士火鸡面 丝带樱桃 电影爆米花 爱心巧克力 日式拉面 太阳煎蛋
      海苔饭团 法式黄油 热汤锅 鲜虾寿司 草莓芭菲 鲜肉大包`],
    chinese: ['中餐', `北京烤鸭 宫保鸡丁 麻婆豆腐 东坡肉 糖醋里脊 水煮牛肉
      鱼香肉丝 清蒸鲈鱼 白切鸡 回锅肉 干锅花菜 地三鲜
      扬州炒饭 卤肉饭 广式煲仔饭 兰州牛肉面 担担面 炸酱面
      过桥米线 螺蛳粉 鲜虾云吞面 锅贴煎饺 生煎包 糯米烧卖
      水晶虾饺 叉烧包 广式肠粉 荷叶糯米鸡 油条豆浆 煎饼果子
      肉夹馍 凉皮 手抓饼 韭菜盒子 春卷 酸辣粉`],
    sweet: ['甜点', `草莓蛋糕 焦糖布丁 蛋挞 爱心马卡龙 提拉米苏 华夫饼
      甜甜圈 樱桃甜筒 蓝莓冰棒 草莓卷 星形饼干 柠檬派
      可颂 樱花冻 碱水结 法棍 贝果 肉桂卷
      草莓牛奶 柠檬水 草莓汽水 冰咖啡 蜜桃茶 蓝色冰沙
      花茶壶 摩卡壶 拉花咖啡 抹茶 热可可 蜂蜜
      三色团子 汤圆 月饼 冰糖葫芦`],
    fruit: ['果蔬', `草莓 樱桃 蜜桃 苹果 梨 橘子
      柠檬 西瓜 葡萄 菠萝 猕猴桃 石榴
      芒果 香蕉 蓝莓 牛油果 火龙果 木瓜
      胡萝卜 番茄 西兰花 小白菜 茄子 玉米
      蒜头 小葱 辣椒 香菇 黄椒 南瓜
      豌豆 水萝卜 黄瓜 洋葱 生姜 红薯`],
  };
  const groups = Object.keys(sheets);
  const names = Object.fromEntries(groups.map(key => [key, sheets[key][1].split(/\s+/)]));
  const storageKey = 'love_menu_cover_v1';
  const dialog = document.getElementById('stickerBook');
  const tabs = document.getElementById('stickerTabs');
  const grid = document.getElementById('stickerGrid');
  const cover = document.getElementById('coverArt');
  let selected = localStorage.getItem(storageKey) || '';
  if (!groups.some(key => names[key].includes(selected))) selected = '番茄炒蛋';

  function tile(key, index) {
    const position = (index % 6) * 20 + '% ' + Math.floor(index / 6) * 20 + '%';
    return `<span class="paint" aria-hidden="true" data-art="${key}" style="--art-pos:${position}"></span>`;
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
    menu: ['chinese-0', 'food-21', 'chinese-12', 'sweet-0', 'food-14', 'chinese-24'],
    orders: ['food-6', 'chinese-15', 'chinese-21', 'sweet-5', 'food-28', 'fruit-0'],
    gacha: ['sweet-3', 'food-18', 'sweet-8', 'fruit-8', 'sweet-13', 'sweet-10'],
    wishes: ['sweet-0', 'food-34', 'sweet-4', 'fruit-2', 'sweet-19', 'food-27'],
    settings: ['fruit-0', 'sweet-12', 'fruit-6', 'sweet-26', 'fruit-8', 'sweet-2'],
    kitchen: ['chinese-1', 'chinese-3', 'food-8', 'chinese-14', 'chinese-23', 'food-32'],
  };
  function decorate(page) {
    document.querySelector('.table-art').innerHTML = borders[page].map(id => {
      const [key, index] = id.split('-');
      return '<i>' + tile(key, Number(index)) + '</i>';
    }).join('');
  }
  document.getElementById('paintCount').textContent = groups.reduce((n, k) => n + names[k].length, 0) + ' 张';
  decorate('menu');
  return { tile, decorate };
})();
