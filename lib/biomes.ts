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
    skyTop: "#c9e6a0",
    skyBottom: "#eef7d9",
    ground: "#5a9e4f",
    groundShadow: "#417539",
    dark: false,
  },
  corgi: {
    name: "Sunny Backyard",
    skyTop: "#aee2ff",
    skyBottom: "#e3f6ff",
    ground: "#8dc86a",
    groundShadow: "#6fac4f",
    dark: false,
  },
  rhino: {
    name: "Golden Savanna",
    skyTop: "#ffd18a",
    skyBottom: "#ffe9bf",
    ground: "#c9a35a",
    groundShadow: "#a9843f",
    dark: false,
  },
};
