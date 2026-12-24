/** 캐릭터가 함께 쓰는 색(그라데이션). 색감을 통일하려면 여기서만 바꾼다. */
const G = {
  skin: ['#ffe9d2', '#ffcfae'], blue: ['#7cc0ff', '#4a90e0'], royal: ['#6fa4f4', '#3c6fc8'], red: ['#ff7560', '#cf3a3e'], green: ['#7ed685', '#46a457'],
  violet: ['#b99cff', '#7f5cd6'], aqua: ['#b6f0fc', '#62bfe0'], orange: ['#ffb765', '#e8842e'], gold: ['#ffe88a', '#f0a828'], blond: ['#ffdf82', '#e8a53a'],
  brown: ['#c98a55', '#8f5430'], darkbrown: ['#80604c', '#4c372b'], silver: ['#ffffff', '#c6d6f0'], plate: ['#ffffff', '#c3d2e4'], steel: ['#ffffff', '#b4cbe0'],
  shadowsteel: ['#fbf2ff', '#b79ae0'], iron: ['#6d6690', '#35304c'], wood: ['#d99a5e', '#9a6034'], night: ['#6a6296', '#3a3458'], ice: ['#d2f8ff', '#5fc0f2'],
  slime: ['#a4f07a', '#48b043'], batp: ['#b98cf4', '#6f46b8'], goblin: ['#b4de68', '#6f9e3c'], bone: ['#fffaea', '#d2c8ae'], rock: ['#aab3c8', '#626a82'], demon: ['#ff6a72', '#b0243e'],
};
export const DEFS = `<defs>${Object.entries(G).map(([id, [a, b]]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>`;
