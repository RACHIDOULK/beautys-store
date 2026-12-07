from __future__ import annotations

import argparse
import json
import re
import time
from pathlib import Path
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser

import pandas as pd
import requests
from bs4 import BeautifulSoup


BASE_URL = "https://parasalma.ma"
CATALOGUE_URL = f"{BASE_URL}/catalogue"
USER_AGENT = "BeautysScraper/1.0"
OUTPUT_PATH = Path(__file__).with_name("raw_products.xlsx")
MAX_CATALOG_PAGES = 500
PRICE_PATTERN = re.compile(r"([\d\s\u00a0.,]+)\s*DH\b", re.IGNORECASE)


class PoliteClient:
    def __init__(self, delay_seconds: float) -> None:
        self.delay_seconds = delay_seconds
        self.session = requests.Session()
        self.session.headers.update({"User-Agent": USER_AGENT})

        robots_url = urljoin(BASE_URL, "/robots.txt")
        response = self.session.get(robots_url, timeout=20)
        response.raise_for_status()
        self.robots = RobotFileParser()
        self.robots.parse(response.text.splitlines())
        self.last_request_at = time.monotonic()

    def get(self, url: str) -> requests.Response:
        parsed_url = urlparse(url)
        if parsed_url.scheme != "https" or parsed_url.hostname not in {
            "parasalma.ma",
            "www.parasalma.ma",
        }:
            raise ValueError(f"Refusing to fetch an external URL: {url}")
        if not self.robots.can_fetch(USER_AGENT, url):
            raise PermissionError(f"robots.txt disallows this URL: {url}")

        elapsed = time.monotonic() - self.last_request_at
        if elapsed < self.delay_seconds:
            time.sleep(self.delay_seconds - elapsed)

        response = self.session.get(url, timeout=20)
        self.last_request_at = time.monotonic()
        response.raise_for_status()
        return response


def product_slug(url: str) -> str:
    return urlparse(url).path.rstrip("/").rsplit("/", maxsplit=1)[-1]


def parse_price_text(text: str) -> str:
    match = PRICE_PATTERN.search(text)
    return match.group(1).strip() if match else ""


def catalogue_items(soup: BeautifulSoup) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    seen_urls: set[str] = set()

    for anchor in soup.select('a[href^="/produit/"]'):
        item = anchor.find_parent("li")
        if item is None:
            continue

        product_url = urljoin(BASE_URL, anchor["href"])
        if product_url in seen_urls:
            continue
        seen_urls.add(product_url)

        items.append(
            {
                "name": anchor.get_text(" ", strip=True),
                "price_text": parse_price_text(item.get_text(" ", strip=True)),
                "reference": product_slug(product_url),
                "url": product_url,
            }
        )

    return items


def next_catalogue_url(soup: BeautifulSoup, current_url: str) -> str | None:
    next_anchor = soup.select_one('a[rel~="next"]')
    if next_anchor is None:
        for anchor in soup.select("nav.pagination a, .pagination a"):
            label = " ".join(
                [
                    anchor.get_text(" ", strip=True),
                    anchor.get("aria-label", ""),
                    anchor.get("title", ""),
                ]
            )
            if re.search(r"\b(next|suivant|suivante)\b", label, re.IGNORECASE):
                next_anchor = anchor
                break

    if next_anchor is None or not next_anchor.get("href"):
        return None

    return urljoin(current_url, next_anchor["href"])


def product_jsonld(soup: BeautifulSoup) -> dict[str, object]:
    pending: list[object] = []
    for script in soup.select('script[type="application/ld+json"]'):
        try:
            pending.append(json.loads(script.string or script.get_text()))
        except json.JSONDecodeError:
            continue

    while pending:
        value = pending.pop()
        if isinstance(value, list):
            pending.extend(value)
        elif isinstance(value, dict):
            pending.extend(value.get("@graph", []))
            product_type = value.get("@type", [])
            if isinstance(product_type, str):
                product_type = [product_type]
            if "Product" in product_type:
                return value

    return {}


def first_image(value: object) -> str:
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        for item in value:
            image = first_image(item)
            if image:
                return image
    if isinstance(value, dict):
        return str(value.get("url") or value.get("contentUrl") or "")
    return ""


def availability_from_product(product: dict[str, object], page_text: str) -> str:
    offers = product.get("offers")
    if isinstance(offers, list):
        offers = offers[0] if offers else {}
    if isinstance(offers, dict):
        availability = str(offers.get("availability", "")).lower()
        if "limitedavailability" in availability:
            return "Stock limité"
        if "outofstock" in availability or "soldout" in availability:
            return "Rupture de stock"
        if "instock" in availability:
            return "En stock"

    for label in ("Stock limité", "Rupture de stock", "En stock"):
        if re.search(re.escape(label), page_text, re.IGNORECASE):
            return label
    return ""


def extract_product_details(
    soup: BeautifulSoup, listing: dict[str, str]
) -> dict[str, str]:
    product = product_jsonld(soup)
    page_text = soup.get_text(" ", strip=True)
    heading = soup.select_one(".seo-content h1, main h1, h1")
    name = str(product.get("name") or "").strip()
    if not name and heading:
        name = heading.get_text(" ", strip=True)

    brand_value = product.get("brand")
    if isinstance(brand_value, dict):
        brand = str(brand_value.get("name") or "").strip()
    elif isinstance(brand_value, str):
        brand = brand_value.strip()
    else:
        brand_link = soup.find("a", href=re.compile(r"[?&]brand="))
        brand = brand_link.get_text(" ", strip=True) if brand_link else ""

    image_url = first_image(product.get("image"))
    if not image_url:
        image_tag = soup.find("meta", attrs={"property": "og:image"})
        image_url = str(image_tag.get("content") or "") if image_tag else ""

    description = str(product.get("description") or "").strip()
    if not description:
        description_tag = soup.find("meta", attrs={"name": "description"})
        description = str(description_tag.get("content") or "").strip() if description_tag else ""

    reference = str(
        product.get("sku") or product.get("mpn") or product.get("productID") or listing["reference"]
    ).strip()
    category_value = product.get("category")
    category = str(category_value).strip() if isinstance(category_value, str) else ""

    return {
        **listing,
        "name": name or listing["name"],
        "brand": brand,
        "reference": reference,
        "image_url": image_url,
        "description": description,
        "availability": availability_from_product(product, page_text),
        "source_category": category,
    }


def scrape(args: argparse.Namespace) -> pd.DataFrame:
    client = PoliteClient(args.delay_seconds)
    current_url: str | None = CATALOGUE_URL
    visited_pages: set[str] = set()
    listings: list[dict[str, str]] = []
    page_limit = MAX_CATALOG_PAGES if args.full else args.max_pages

    while current_url and current_url not in visited_pages and len(visited_pages) < page_limit:
        visited_pages.add(current_url)
        response = client.get(current_url)
        soup = BeautifulSoup(response.text, "html.parser")
        listings.extend(catalogue_items(soup))
        current_url = next_catalogue_url(soup, current_url)
        if not args.full and len(listings) >= args.product_limit:
            break

    unique_listings = list({item["url"]: item for item in listings}.values())
    if not args.full:
        unique_listings = unique_listings[: args.product_limit]
    if not unique_listings:
        raise RuntimeError("No products were found in the allowed catalogue pages.")

    print(
        f"Found {len(listings)} catalogue entries on "
        f"{len(visited_pages)} page(s); enriching {len(unique_listings)} product(s)."
    )
    records = []
    for listing in unique_listings:
        response = client.get(listing["url"])
        records.append(
            extract_product_details(
                BeautifulSoup(response.text, "html.parser"), listing
            )
        )

    return pd.DataFrame(records)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Fetch a small, robots.txt-compliant sample from Parasalma."
    )
    parser.add_argument("--max-pages", type=int, default=3)
    parser.add_argument("--product-limit", type=int, default=3)
    parser.add_argument("--delay-seconds", type=float, default=1.5)
    parser.add_argument(
        "--full",
        action="store_true",
        help="Process every product on discovered catalogue pages.",
    )
    args = parser.parse_args()
    if args.max_pages < 1 or args.product_limit < 1 or args.delay_seconds < 1:
        parser.error("--max-pages, --product-limit, and --delay-seconds must be at least 1.")

    products = scrape(args)
    products.to_excel(OUTPUT_PATH, index=False)
    print(f"Saved {len(products)} product(s) to {OUTPUT_PATH}")
    print(
        products[
            ["name", "brand", "price_text", "reference", "url"]
        ].to_string(index=False)
    )


if __name__ == "__main__":
    main()
