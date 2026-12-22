import type { IFileType } from "../core/model";

export const providerLabel = (provider: IFileType | null): string => {
  switch (provider) {
    case "firstFile":
      return "First Provider";
    case "secondFile":
      return "Second Provider";
    case null:
      return "Unsupported format";
    default: {
      const unkownProvider: never = provider;
      return unkownProvider;
    }
  }
};
