// Topplistan: alla publicerade utövare + betygen, rankade per kategori.
import { cache } from "react";
import { listPublishedPractitioners } from "./practitioners.ts";
import { ratingSummaries } from "./ratings.ts";
import { rankByCategory } from "../ranking.ts";

export const getTopList = cache(async () => {
  const [all, ratings] = await Promise.all([listPublishedPractitioners(), ratingSummaries()]);
  return rankByCategory(all, ratings);
});
