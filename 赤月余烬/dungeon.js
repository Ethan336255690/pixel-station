const stages = [
  {
    name: '烬火庭院',
    boss: '熔火禁卫',
    floor: 'arena',
    skin: 'sentinel',
    color: '#ff7737',
    hp: 2600,
    strength: 1,
    rank: 1
  },
  {
    name: '荆棘幽林',
    boss: '棘冠古树',
    floor: 'grove',
    skin: 'tree',
    color: '#73e789',
    hp: 4800,
    strength: 1.5,
    rank: 1
  },
  {
    name: '霜魂回廊',
    boss: '霜冠女王',
    floor: 'frost',
    skin: 'queen',
    color: '#73dbff',
    hp: 10000,
    strength: 2.2,
    rank: 2
  },
  {
    name: '流沙陵墓',
    boss: '砂海祭司',
    floor: 'sand',
    skin: 'priest',
    color: '#ffc34b',
    hp: 18800,
    strength: 3,
    rank: 2
  },
  {
    name: '沉潮祭坛',
    boss: '深海巨螯',
    floor: 'tide',
    skin: 'crab',
    color: '#3de5e4',
    hp: 26000,
    strength: 3.8,
    rank: 3
  },
  {
    name: '风暴塔顶',
    boss: '雷翼裁决者',
    floor: 'storm',
    skin: 'eagle',
    color: '#95baff',
    hp: 42500,
    strength: 4.6,
    rank: 3
  },
  {
    name: '熔心铸炉',
    boss: '焚炉魔像',
    floor: 'forge',
    skin: 'golem',
    color: '#ff612e',
    hp: 66000,
    strength: 5.5,
    rank: 4
  },
  {
    name: '星陨圣堂',
    boss: '虚空之眼',
    floor: 'astral',
    skin: 'eye',
    color: '#dc7eff',
    hp: 110000,
    strength: 6.2,
    rank: 4
  },
  {
    name: '深渊王座',
    boss: '赤月领主',
    floor: 'abyss',
    skin: 'boss',
    color: '#fe406e',
    hp: 185000,
    strength: 7,
    rank: 4
  }
];
const milestones = [
  { level: 5, name: '震荡斩', icon: 'dash', color: '#ffa562', desc: '挥剑与冲刺击退敌人，首领免疫' },
  { level: 10, name: '破弹飞剑', icon: 'blade', color: '#6cffff', desc: '每把飞剑可截碎 1 枚敌弹' },
  { level: 15, name: '镜返', icon: 'gem', color: '#e2a1ff', desc: '飞剑可消 2 弹，每次向最近目标反射光矛' },
  { level: 20, name: '天剑风暴', icon: 'swords', color: '#ffda69', desc: '战斗中每 4 秒唤出 24 把追踪剑' },
  { level: 25, name: '赤月无双', icon: 'fire', color: '#ff6a52', desc: '涅槃追加天剑风暴并返还一半能量' }
];
const roomTypes = {
  battle: ['战斗', 'swords', '#ffb375'],
  elite: ['精英', 'skull', '#ef93ff'],
  chest: ['宝箱', 'chest', '#ffd455'],
  spring: ['圣泉', 'cross', '#73edb1'],
  boss: ['首领', 'crown', '#ff5261']
};
const qualities = ['普通', '精良', '稀有', '史诗', '传说'];
const colors = ['#e0e0eb', '#6ff29a', '#64c2ff', '#d696ff', '#ffbf45'];
const gearTypes = [
  ['武器', 'blade', '伤害', ['铁剑', '猎魔刃', '破晓之锋', '焚天巨剑', '斩月圣剑']],
  ['护甲', 'armor', '生命上限', ['锁甲', '守夜甲', '霜钢战甲', '冥炎重铠', '永恒圣铠']],
  ['饰品', 'gem', '攻速', ['石坠', '风灵坠', '雷鸣之眼', '虚空灵石', '赤月之心']]
];
const gearValues = [10, 18, 28, 42, 60];
function itemInfo(slot, rank) {
  const [type, icon, stat, names] = gearTypes[slot];
  return {
    slot,
    type,
    icon,
    rank,
    quality: qualities[rank],
    color: colors[rank],
    name: names[rank],
    value: gearValues[rank],
    bonus: stat + ' +' + gearValues[rank] + (slot === 1 ? '' : '%')
  };
}
function adjacent(a, b) {
  return Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1;
}
function newFloor() {
  const start = [0, 2, 6, 8][Math.floor(Math.random() * 4)],
    boss = 8 - start;
  const holes = [1, 3, 4, 5, 7].filter((i) => !adjacent(i, start));
  const hole = holes[Math.floor(Math.random() * holes.length)];
  const bag = ['battle', 'battle', 'elite', 'elite', 'chest', 'spring'];
  const rooms = Array.from({ length: 9 }, (_, i) => {
    if (i === hole) return null;
    const type =
      i === start ? 'battle' : i === boss ? 'boss' : bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
    return { id: i, type, seen: false, visited: false, cleared: false };
  });
  return { rooms, start };
}
