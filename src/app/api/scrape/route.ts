import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";
import type { RFPMetadata, DocumentLink, CriterionWeight } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL est requise" }, { status: 400 });
    }

    if (!url.includes("marches-publics.gouv.fr")) {
      return NextResponse.json(
        { error: "L'URL doit provenir de marches-publics.gouv.fr" },
        { status: 400 }
      );
    }

    console.log("[API/scrape] Fetching:", url);

    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "fr-FR,fr;q=0.9",
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      console.error("[API/scrape] HTTP error:", response.status);
      return NextResponse.json(
        { error: `Impossible de r\u00e9cup\u00e9rer la page (HTTP ${response.status})` },
        { status: 400 }
      );
    }

    const html = await response.text();
    console.log("[API/scrape] HTML length:", html.length);

    const $ = cheerio.load(html);
    const metadata = extractMetadata($, html);

    console.log("[API/scrape] Metadata extracted:", {
      ref: metadata.reference,
      title: metadata.title?.substring(0, 60),
      docLinks: metadata.documentLinks.length,
    });

    // Don't send rawHtml back to client (too large)
    const { rawHtml, ...metadataClean } = metadata;

    return NextResponse.json({ success: true, metadata: metadataClean });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[API/scrape] Error:", msg);
    return NextResponse.json(
      { error: `Erreur lors du scraping : ${msg}` },
      { status: 500 }
    );
  }
}

function extractMetadata(
  $: cheerio.CheerioAPI,
  html: string
): RFPMetadata {
  // Use text-based extraction for PLACE portal which uses dynamic content
  const text = $("body").text();

  // Extract reference (e.g. 26011)
  const refMatch = text.match(/r\u00e9f\u00e9rence[^:]*:?\s*(\d{4,6})/i);
  const reference = refMatch ? refMatch[1] : "";

  // Extract title from h1 or page title
  const title =
    $("h1").first().text().trim() ||
    $("title").text().replace(/\s*-\s*PLACE.*$/, "").trim() ||
    "";

  // Extract object
  const object =
    findLabelValue($, "Objet") ||
    findLabelValue($, "Objet du march\u00e9") ||
    title ||
    "";

  // Extract organisme / buyer
  const organisme =
    findLabelValue($, "Organisme") ||
    findLabelValue($, "Organisme acheteur") ||
    "";

  const buyer =
    findLabelValue($, "Acheteur") ||
    findLabelValue($, "Entit\u00e9") ||
    organisme ||
    "";

  // Extract deadline
  const deadlineRaw =
    findLabelValue($, "Date limite") ||
    findLabelValue($, "Date et heure limite") ||
    "";
  const deadline = deadlineRaw
    .replace(/\(heure de Paris\)/gi, "")
    .replace(/\s*transmission\s*\S*/gi, "")
    .replace(/\s*\u00e9lectronique\s*/gi, "")
    .trim();

  // Extract procedure
  const procedure =
    findLabelValue($, "Proc\u00e9dure") ||
    findLabelValue($, "Proc\u00e9d\u00e9") ||
    findLabelValue($, "Type de march\u00e9") ||
    "";

  // Extract duration
  const duration =
    findLabelValue($, "Dur\u00e9e") ||
    findLabelValue($, "Dur\u00e9e du march\u00e9") ||
    "";

  // Extract amount
  const amountEstimate =
    findLabelValue($, "Montant") ||
    findLabelValue($, "Montant estim\u00e9") ||
    findLabelValue($, "Budget") ||
    "";

  // Extract criteria
  const criteria = extractCriteria($, html);

  // Extract document links
  const documentLinks = extractDocumentLinks($);

  return {
    reference,
    title,
    object,
    buyer,
    buyerEntity: organisme,
    organisme,
    deadline,
    typeAvis: findLabelValue($, "Type d'avis") || findLabelValue($, "Type") || "",
    procedure,
    duration,
    amountEstimate,
    criteria,
    documentLinks,
    rawHtml: html,
  };
}

function findLabelValue($: cheerio.CheerioAPI, label: string): string {
  // Strategy 1: Find label element, get sibling value
  let result = "";
  const labelLower = label.toLowerCase();

  $("span, td, div, label, p, dt, dd, li, b, strong").each((_i, el) => {
    if (result) return false; // stop once found
    const elText = $(el).text().trim();
    if (
      elText.toLowerCase().startsWith(labelLower) &&
      elText.length > label.length + 1 &&
      elText.length < label.length + 200
    ) {
      // Extract the value part after the label
      const value = elText.substring(label.length).replace(/^[\s:–\-]+/, "").trim();
      if (value.length > 0) {
        result = value;
        return false;
      }
    }
  });

  if (result) return result.replace(/\s+/g, " ").trim();

  // Strategy 2: Label in one element, value in the next sibling
  $("span, td, dt, div, label, p, li, b, strong").each((_i, el) => {
    if (result) return false;
    const elText = $(el).text().trim();
    if (elText.toLowerCase() === labelLower) {
      const next = $(el).next();
      if (next.length) {
        result = next.text().trim();
      } else {
        // Try parent's next sibling
        const parentNext = $(el).parent().next();
        if (parentNext.length) {
          result = parentNext.text().trim().substring(0, 200);
        }
      }
      return false;
    }
  });

  return result.replace(/\s+/g, " ").trim();
}

function extractCriteria(
  $: cheerio.CheerioAPI,
  html: string
): CriterionWeight[] {
  const criteria: CriterionWeight[] = [];

  // Look for criteria patterns like "Prix : 60%" or "Critère : Nom (XX points)"
  const patterns = [
    /(?:prix|co\u00fbt)\s*[,:]?\s*(\d+)\s*%\s*\s*\((\d+)\s*(?:points?|pts)\)/gi,
    /(?:prix|co\u00fbt)\s*[,:]?\s*(\d+)\s*(?:points?|pts)\s*\s*\((\d+)\s*%\)/gi,
    /valeur technique\s*[,:]?\s*(\d+)\s*%\s*\s*\((\d+)\s*(?:points?|pts)\)/gi,
    /valeur technique\s*[,:]?\s*(\d+)\s*(?:points?|pts)\s*\s*\((\d+)\s*%\)/gi,
    /crit\u00e8re[^:]*:\s*([^,(\n]+?)\s*[(:]\s*(\d+)%?\s*(?:points?|pts)?\s*[)]?/gi,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(html)) !== null) {
      const name = match[1]?.trim() || "";
      const weight = match[2] ? parseInt(match[2]) : null;
      if (name && weight && weight > 0 && weight <= 100) {
        if (!criteria.some((c) => c.name.toLowerCase().includes(name.toLowerCase()))) {
          criteria.push({ name, weight });
        }
      }
    }
  }

  return criteria;
}

function extractDocumentLinks($: cheerio.CheerioAPI): DocumentLink[] {
  const links: DocumentLink[] = [];
  const seen = new Set<string>();

  // Find all links on the page that look like document downloads
  $("a[href]").each((_i, el) => {
    const href = $(el).attr("href") || "";
    const text = $(el).text().trim();

    if (!href || !text || text.length < 3) return;
    if (seen.has(href)) return;

    // Filter for document-related links
    const isDoc =
      href.includes("download") ||
      href.includes("document") ||
      href.includes("fichier") ||
      href.includes("piece") ||
      href.includes("DCE") ||
      href.includes("telechargement") ||
      href.includes("action=telecharger") ||
      href.includes("action=download") ||
      /\.(pdf|xls|xlsx|doc|docx|zip)$/i.test(href);

    if (!isDoc) return;

    let fullUrl = href;
    if (href.startsWith("/")) {
      fullUrl = `https://www.marches-publics.gouv.fr${href}`;
    } else if (!href.startsWith("http")) {
      fullUrl = `https://www.marches-publics.gouv.fr/${href}`;
    }

    seen.add(href);
    links.push({
      name: text.substring(0, 200),
      url: fullUrl,
    });
  });

  return links;
}
