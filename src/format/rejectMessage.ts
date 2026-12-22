import type { IRejectReason } from "../core/model";

export const rejectMessage = (reason: IRejectReason): string => {
  switch (reason) {
    case "MISSING_FIELDS":
      return "Missing Fields";
    case "INVALID_AMOUNT":
      return "Invalid Amount";
    case "INVALID_DATE":
      return "Invalid Date";
    case "UNSUPPORTED_CURRENCY":
      return "Unsupported Currency";
    case "DUPLICATE":
      return "Duplicate ID";
    case "UNSUPPORTED_REFUND":
      return "Unsupported Refund";
    default: {
      const unreachable: never = reason;
      return unreachable;
    }
  }
};
