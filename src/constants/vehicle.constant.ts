export const MANUFACTURERS = {
  AUDI: 1,
  LEXUS: 26,
  INFINITY: 3,
  MERCEDES: 31,
  CADILLAC: 47,
} as const;

export const GEARBOX_TYPES = {
  AUTOMATIC: 102,
} as const;

export const SORT_ORDERS = {
  LOWEST_KILOMETRAGE: 5,
} as const;

export const ENGINE_TYPES = {
  PETROL: 1101,
} as const;

export type TSortOrder = (typeof SORT_ORDERS)[keyof typeof SORT_ORDERS];
export type TGearBox = (typeof GEARBOX_TYPES)[keyof typeof GEARBOX_TYPES];
export type TEngineType = (typeof ENGINE_TYPES)[keyof typeof ENGINE_TYPES];
export type TManufacturer = (typeof MANUFACTURERS)[keyof typeof MANUFACTURERS];
