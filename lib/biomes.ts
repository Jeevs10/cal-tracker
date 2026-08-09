import type { CompanionSpecies } from "@/lib/companions";

export type BiomeConfig = {
  name: string;
  skyTop: string;
  skyBottom: string;
  ground: string;
  groundShadow: string;
  dark: boolean; // whether overlaid text needs light-on-dark treatment
};

export const BIOMES: Record<CompanionSpecies, BiomeConfig> = {
  dino: {
    name: "Fern Valley",
    skyTop: "#d4e8c4",
    skyBottom: "#f3f7ec",
    ground: "#7fb377",
    groundShadow: "#5f9166",
    dark: false,
  },
  corgi: {
    name: "Sunny Backyard",
    skyTop: "#c3e6f5",
    skyBottom: "#eaf6fa",
    ground: "#a3cf8f",
    groundShadow: "#85b371",
    dark: false,
  },
  rhino: {
    name: "Golden Savanna",
    skyTop: "#f5d9a8",
    skyBottom: "#f9ecd4",
    ground: "#d3b378",
    groundShadow: "#b89a5f",
    dark: false,
  },
};
