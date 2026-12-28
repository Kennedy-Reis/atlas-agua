/** Colours of godot/src/world/palette.gd, as sRGB numbers. */
export const WHITE = 0xf7f2e6;
export const STONE = 0xc9bfae;
export const PAVEMENT = 0xbdb4a4;
export const ASPHALT = 0x6c6964;
export const COBBLE = 0x8f8474;
export const QUAY = 0x9a9184;
export const WOOD = 0x8b5a34;
export const DARK_WOOD = 0x56351c;
export const GLASS = 0x2b4a55;
export const STEEL = 0x8f9a9e;
export const IRON = 0x24594a;
export const LEAF = 0x4c9a3f;
export const DARK_LEAF = 0x2f7a3a;

export const MARKET_YELLOW = 0xe0a83a;
export const TERRACOTTA = 0xb4532f;
export const CLAY_TILE = 0xa8452f;
export const CLAY_RIDGE = 0xc4633f;
export const BRICK = 0xcf9a6a;

export const THEATRE_PINK = 0xe08d7c;
export const THEATRE_ROSE = 0xcf7767;
export const MOSAIC_GREEN = 0x1f8a4c;
export const MOSAIC_YELLOW = 0xf2c230;
export const MOSAIC_BLUE = 0x2459a8;
export const MOSAIC_RED = 0xc93a2b;
export const GOLD = 0xe5a93c;

export const BOAT_BLUE = 0x1f5fae;
export const HULL_RED = 0x9c3b2e;

export const SIGN_GREEN = 0x143329;
export const SIGN_TEXT = 0xfff6df;
export const LAMP_GLOW = 0xfff0b8;

export const HOUSES = [
  0xe8cf8f, 0xd9a08a, 0x9dc0b4, 0xe6e0cd, 0xb9c98f, 0x8fb2cc, 0xe0b377, 0xd6b7c4,
] as const;
export const AWNINGS = [0xd13d2b, 0x2459a8, 0x3f8f45, 0xe08a1e] as const;
export const GOODS = [0xf4d03a, 0xaebfc7, 0x451a57, 0xd13d2b, 0xe08a1e, 0x4c9a3f] as const;
export const CLOTHES = [
  0xd1495b, 0x2e86ab, 0xf2a541, 0x4f9d69, 0x8e5ea2,
  0xe4e3d3, 0x1b998b, 0xe36414, 0x5c6bc0, 0xc9d84c,
] as const;
export const SKINS = [0x8d5a3b, 0xb97a50, 0x6e432b, 0xd29c72, 0xa5683f] as const;

export const SKY_TOP = 0x4d93c9;
export const HORIZON = 0xcfe0e2;
export const SKY_BOTTOM = 0x8fa3a3;

function perChannel(color: number, change: (channel: number) => number): number {
  return [16, 8, 0].reduce(
    (sum, shift) => sum | (Math.round(change((color >> shift) & 255)) << shift),
    0,
  );
}

export function darkened(color: number, amount: number): number {
  return perChannel(color, (channel) => channel * (1 - amount));
}

export function lightened(color: number, amount: number): number {
  return perChannel(color, (channel) => channel + (255 - channel) * amount);
}
