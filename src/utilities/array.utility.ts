interface ICompareObjectArraysOptions<T extends object> {
  original: T[];
  compare: T[];
  fields: ComparableFields<T>[];
}

interface ICompareObjectArraysResult<T> {
  isEqual: boolean;
  added: T[];
  removed: T[];
}

export type ComparableFields<T extends object> = {
  [K in keyof T]: T[K] extends TComparableType ? K : never;
}[keyof T];

export type TComparableType =
  | string
  | number
  | boolean
  | null
  | undefined
  | Date;

export const compareObjectArrays = <T extends object>(
  options: ICompareObjectArraysOptions<T>
): ICompareObjectArraysResult<T> => {
  const serializeItemCallback = (item: T) => {
    return options.fields.map((field) => String(item[field] || null)).join("-");
  };

  const originalSet = new Set(
    options.original.map((item) => serializeItemCallback(item))
  );

  const compareSet = new Set(
    options.compare.map((item) => serializeItemCallback(item))
  );

  const isEqual = Array.from(originalSet.values()).every((value) =>
    compareSet.has(value)
  );

  const added = options.compare.filter(
    (item) => !originalSet.has(serializeItemCallback(item))
  );

  const removed = options.original.filter(
    (item) => !compareSet.has(serializeItemCallback(item))
  );

  return { isEqual, added, removed };
};

export const removeDuplicatesFromObjectArray = <T extends object, K>(
  array: T[],
  callback: (item: T) => K
): T[] => {
  const seen = new Set<K>();
  const result: T[] = [];

  array.forEach((item) => {
    const key = callback(item);

    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  });

  return result;
};
