import {
  TGearBox,
  TSortOrder,
  TEngineType,
  TManufacturer,
} from "@Constants/vehicle.constant";

export interface IRange {
  min: number;
  max: number;
}

export interface IVehicleFilter {
  manufacturer?: TManufacturer[];
  price?: IRange;
  km?: IRange;
  engineval?: IRange;
  engineType?: TEngineType[];
  gearBox?: TGearBox[];
  priceOnly?: boolean;
  imgOnly?: boolean;
  Order?: TSortOrder;
}

export const buildFilterQuery = (filter: IVehicleFilter): URLSearchParams => {
  const params = new URLSearchParams();

  if (filter.manufacturer) {
    params.append("manufacturer", filter.manufacturer.join(","));
  }

  if (filter.price) {
    params.append("price", `${filter.price.min}-${filter.price.max}`);
  }

  if (filter.km) {
    params.append("km", `${filter.km.min}-${filter.km.max}`);
  }

  if (filter.engineval) {
    params.append(
      "engineval",
      `${filter.engineval.min}-${filter.engineval.max}`
    );
  }

  if (filter.engineType) {
    params.append("engineType", filter.engineType.join(","));
  }

  if (filter.gearBox) {
    params.append("gearBox", filter.gearBox.join(","));
  }

  if (filter.priceOnly) {
    params.append("priceOnly", "1");
  }

  if (filter.imgOnly) {
    params.append("imgOnly", "1");
  }

  if (filter.Order) {
    params.append("Order", filter.Order.toString());
  }

  return params;
};
