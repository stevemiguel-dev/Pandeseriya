// Who's in the bayan: palengke vendors and townsfolk. Add people or stalls here.
export const FARE = 2; // round trip, paid going in
export const VENDORS = {
  rosa: { name: 'Aling Rosa', stall: 'BIGASAN', goods: ['flour', 'yeast', 'sugar'], x: -12, z: -16.5, awning: 0xd65b45,
    look: { skin: 0xc68a5e, shirt: 0x7cb4d6, pants: 0x55606e, skirt: 0x55606e, hair: 0x2a1c16, style: 'bun', apron: 0xfff1d6, lashes: true },
    lines: ['Suki! Bagong dating ang harina.', 'Mura dito kaysa ipadala pa sa inyo.', 'Kumusta ang panaderya? Este, ang kaldero?'] },
  ben: { name: 'Mang Ben', stall: 'NIYUGAN', goods: ['coconut', 'ube', 'dahon'], x: -6, z: -16.5, awning: 0x5f8f56,
    look: { skin: 0xa86f48, shirt: 0xf6f0dc, pants: 0x4a4a52, hair: 0x8d8780, style: 'short', stubble: true, big: true },
    lines: ['Kakayod ko lang niyan, sariwa!', 'Pan de coco ba? Damihan mo ang asukal.', 'Ang mahal ng pamasahe ngayon, ano?'] },
  cora: { name: 'Ate Cora', stall: 'KESO AT MANTIKILYA', goods: ['butter', 'cheese', 'egg'], x: 4, z: -16.5, awning: 0xf2b84b,
    look: { skin: 0xe0ae84, shirt: 0xcdb8df, pants: 0x35517a, hair: 0x3b2418, style: 'pony', lashes: true, apron: 0xfffaf0 },
    lines: ['Pang-ensaymada? Ito ang pinakamasarap.', 'Huwag mong iwan sa araw ang butter!', 'Balik ka, ha. May tawad ka sa susunod.'] },
};
export const TOWNSFOLK = {
  taho: { name: 'Mang Isko', role: 'Taho vendor', x: 8.6, z: -14.2,
    look: { skin: 0xb77a50, shirt: 0xffffff, pants: 0x6b5a48, hair: 0x1f1612, style: 'cap', cap: 0x4f8fc0, towel: true },
    lines: ['Tahooo! Mainit pa!', 'Maaga akong gumigising, parang panadero.', 'Sa may monumento ang daming tao tuwing hapon.'] },
  lolo: { name: 'Lolo Andoy', role: 'Keeper of town stories', x: 10, z: -16,
    look: { skin: 0xbd8560, shirt: 0xe9e0c8, pants: 0x5a4a3a, hair: 0xd9d4cf, style: 'short', glasses: true, elder: true },
    lines: ['Noong araw, limang sentimo lang ang pandesal.', 'Kilala ko ang lola mo. Magaling magmasa.', 'Upo ka muna, apo. Hindi tatakbo ang palengke.'] },
  mika: { name: 'Mika', role: 'Waiting for her barkada', x: 12, z: -14.6,
    look: { skin: 0xd9a074, shirt: 0xf4c7cf, pants: 0x35517a, skirt: 0x35517a, hair: 0x2c1c14, style: 'long', lashes: true, bag: 0x6fae62 },
    lines: ['Ang tagal nila! Lagi na lang late.', 'Ikaw yung nagbebenta ng pandesal sa kubo?', 'Picture tayo sa monumento mamaya!'] },
};
