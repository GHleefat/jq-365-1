import { Router, type Request, type Response } from "express";
import axios from "axios";
import * as cheerio from "cheerio";

const router = Router();

interface ParsedArticle {
  title: string;
  url: string;
  summary: string;
  date: string;
}

interface ParsedFeed {
  siteName: string;
  siteUrl: string;
  description: string;
  articles: ParsedArticle[];
}

function extractArticles(
  $: cheerio.CheerioAPI,
  siteUrl: string,
): ParsedArticle[] {
  const articles: ParsedArticle[] = [];
  const seen = new Set<string>();

  const selectors = [
    "article",
    ".post",
    ".article",
    ".entry",
    ".content-item",
    ".post-item",
    ".blog-post",
    ".story",
    ".news-item",
    '[class*="post"]',
    '[class*="article"]',
    "li:has(h2 a), li:has(h3 a), li:has(h4 a)",
  ];

  for (const sel of selectors) {
    $(sel).each((_, el) => {
      if (articles.length >= 20) return;

      const $el = $(el);
      let title = "";
      let url = "";
      let summary = "";
      let date = "";

      const $link = $el.find("a").first();
      const linkText = $link.text().trim();
      const linkHref = $link.attr("href") || "";

      if (linkText.length > 5 && linkText.length < 300) {
        title = linkText;
        url = linkHref;
      } else {
        const $heading = $el.find("h1, h2, h3, h4").first();
        title = $heading.text().trim();
        const $headingLink = $heading.find("a").first();
        url = $headingLink.attr("href") || linkHref;
      }

      if (!title || title.length < 3) return;

      const key = title.toLowerCase().replace(/\s+/g, "");
      if (seen.has(key)) return;
      seen.add(key);

      if (url && !url.startsWith("http")) {
        try {
          const base = new URL(siteUrl);
          url = url.startsWith("/")
            ? `${base.origin}${url}`
            : `${base.origin}/${url}`;
        } catch {
          url = "";
        }
      }

      const $time = $el.find("time").first();
      if ($time.length) {
        date = $time.attr("datetime") || $time.text().trim();
      }
      if (!date) {
        const $dateEl = $el
          .find('[class*="date"], [class*="time"], [class*="meta"]')
          .first();
        if ($dateEl.length) {
          date = $dateEl.text().trim();
        }
      }

      summary = $el.find("p").first().text().trim();
      if (!summary) {
        summary = $el.text().trim().substring(0, 200);
      }
      if (summary.length > 200) {
        summary = summary.substring(0, 200) + "...";
      }

      articles.push({ title, url, summary, date });
    });

    if (articles.length >= 5) break;
  }

  if (articles.length === 0) {
    $("a").each((_, el) => {
      if (articles.length >= 15) return;
      const $a = $(el);
      const text = $a.text().trim();
      const href = $a.attr("href") || "";

      if (text.length < 8 || text.length > 200) return;
      if (href.includes("#") || href.startsWith("javascript")) return;
      if (/^(home|about|contact|login|sign|read more)/i.test(text)) return;

      const key = text.toLowerCase().replace(/\s+/g, "");
      if (seen.has(key)) return;
      seen.add(key);

      let fullUrl = href;
      if (fullUrl && !fullUrl.startsWith("http")) {
        try {
          const base = new URL(siteUrl);
          fullUrl = fullUrl.startsWith("/")
            ? `${base.origin}${fullUrl}`
            : `${base.origin}/${fullUrl}`;
        } catch {
          fullUrl = "";
        }
      }

      articles.push({
        title: text,
        url: fullUrl,
        summary: "",
        date: "",
      });
    });
  }

  return articles;
}

router.post("/fetch", async (req: Request, res: Response): Promise<void> => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== "string") {
      res.status(400).json({ success: false, error: "URL is required" });
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      res.status(400).json({ success: false, error: "Invalid URL format" });
      return;
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      res
        .status(400)
        .json({ success: false, error: "Only HTTP/HTTPS URLs are supported" });
      return;
    }

    const response = await axios.get(url, {
      timeout: 15000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      },
      maxRedirects: 5,
    });

    const html = response.data;
    const $ = cheerio.load(html);

    let siteName =
      $('meta[property="og:site_name"]').attr("content") ||
      $('meta[name="application-name"]').attr("content") ||
      $("title").first().text().trim();

    if (siteName.length > 100) siteName = siteName.substring(0, 100);

    const description =
      $('meta[property="og:description"]').attr("content") ||
      $('meta[name="description"]').attr("content") ||
      "";

    const articles = extractArticles($, url);

    const result: ParsedFeed = {
      siteName: siteName || parsedUrl.hostname,
      siteUrl: url,
      description,
      articles,
    };

    res.json({ success: true, data: result });
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 403) {
        res
          .status(200)
          .json({ success: false, error: "目标网站拒绝访问 (403)" });
        return;
      }
      if (status === 404) {
        res.status(200).json({ success: false, error: "页面未找到 (404)" });
        return;
      }
      if (error.code === "ECONNABORTED") {
        res.status(200).json({ success: false, error: "请求超时，请稍后重试" });
        return;
      }
    }
    const message = error instanceof Error ? error.message : "未知错误";
    res.status(200).json({
      success: false,
      error: "抓取失败: " + message,
    });
  }
});

export default router;
