import fs from "node:fs";
import path from "node:path";
import {
  buildArticleIndex,
  buildChannelIndex,
  buildSubcategoryIndex,
  buildTagIndex,
  buildThemeIndex,
  buildTypeIndex,
  buildVendorIndex,
} from "@/shared/api/dataset";

/**
 * 生成站点 Worker 内部读取的 JSON（/api/v1/data/*.json）。
 * 这些文件只给 Worker 用，构建期写入 public/，由 Astro 原样复制到 dist/。
 */
async function main() {
  const [articles, subcategories, vendors, themeIndex, tags, types] = await Promise.all([
    buildArticleIndex(),
    buildSubcategoryIndex(),
    buildVendorIndex(),
    buildThemeIndex(),
    buildTagIndex(),
    buildTypeIndex(),
  ]);
  const { generatedAt: channelsGeneratedAt, channels } = buildChannelIndex();

  const meta = {
    generatedAt: articles.generatedAt,
    counts: {
      articles: articles.total,
      channels: channels.length,
      subcategories: subcategories.subcategories.length,
      companies: vendors.companies.length,
      themes: themeIndex.themes.length,
      tags: tags.tags.length,
    },
    types,
  };

  const files: Record<string, unknown> = {
    "articles.json": articles,
    "channels.json": { generatedAt: channelsGeneratedAt, channels },
    "subcategories.json": subcategories,
    "vendors.json": vendors,
    "themes.json": themeIndex,
    "tags.json": tags,
    "meta.json": meta,
  };

  const outDir = path.join(process.cwd(), "public", "api", "v1", "data");
  fs.mkdirSync(outDir, { recursive: true });

  for (const [name, data] of Object.entries(files)) {
    fs.writeFileSync(path.join(outDir, name), `${JSON.stringify(data, null, 2)}\n`, "utf8");
  }

  console.log(
    `[content:api] ${articles.total} 篇文章，${channels.length} 个频道，${vendors.companies.length} 家厂商，${themeIndex.themes.length} 个主题 → public/api/v1/data`,
  );
}

main().catch((error) => {
  console.error(`[content:api] 生成失败：${(error as Error).message}`);
  process.exit(1);
});
