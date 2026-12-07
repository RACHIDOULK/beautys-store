from __future__ import annotations

import argparse
import re
from decimal import Decimal, InvalidOperation
from pathlib import Path
from urllib.parse import urlparse

import pandas as pd
from dotenv import load_dotenv
from supabase import create_client


DIRECTORY = Path(__file__).parent
DEFAULT_INPUT = DIRECTORY / "raw_products.xlsx"
DEFAULT_OUTPUT = DIRECTORY / "cleaned_products.csv"
ALLOWED_CATEGORIES = {"Parfums", "Maquillage", "Soin", "Cheveux"}
OUTPUT_COLUMNS = [
    "name",
    "brand",
    "price",
    "reference",
    "url",
    "image_url",
    "description",
    "availability",
    "source_category",
    "category",
    "rating",
]


def clean_text(value: object) -> str:
    if pd.isna(value):
        return ""
    text = str(value).replace("\u00a0", " ").strip()
    text = re.sub(
        r"\s*(?:[-|]\s*)?(?:Stock limité|Rupture de stock|En stock)\s*$",
        "",
        text,
        flags=re.IGNORECASE,
    )
    return re.sub(r"\s+", " ", text).strip()


def clean_price(value: object) -> str:
    if pd.isna(value):
        raise ValueError("A product is missing its price.")

    text = str(value).replace("\u00a0", " ").strip()
    text = re.sub(r"(?i)\s*DH\b", "", text)
    text = re.sub(r"\s+", "", text)
    if "," in text:
        text = text.replace(".", "").replace(",", ".")

    try:
        price = Decimal(text)
    except InvalidOperation as error:
        raise ValueError(f"Could not parse product price: {value!r}") from error
    if not price.is_finite() or price <= 0:
        raise ValueError(f"Product price must be a positive number: {value!r}")
    return f"{price:.2f}"


def clean_products(input_path: Path) -> pd.DataFrame:
    frame = pd.read_excel(input_path)
    required = {"name", "brand", "reference", "url"}
    missing = required.difference(frame.columns)
    if missing:
        raise ValueError(f"Input workbook is missing columns: {', '.join(sorted(missing))}")

    price_column = "price_text" if "price_text" in frame.columns else "price"
    if price_column not in frame.columns:
        raise ValueError("Input workbook has no price_text or price column.")

    result = pd.DataFrame()
    result["name"] = frame["name"].map(clean_text)
    result["brand"] = frame["brand"].map(clean_text)
    result["price"] = frame[price_column].map(clean_price)
    for column in (
        "reference",
        "url",
        "image_url",
        "description",
        "availability",
        "source_category",
    ):
        result[column] = (
            frame[column].map(clean_text) if column in frame.columns else ""
        )
    result["category"] = ""
    result["rating"] = ""
    return result[OUTPUT_COLUMNS]


def validated_upload_records(frame: pd.DataFrame) -> list[dict[str, object]]:
    records: list[dict[str, object]] = []
    for row_number, row in frame.iterrows():
        name = clean_text(row.get("name"))
        brand = clean_text(row.get("brand"))
        reference = clean_text(row.get("reference"))
        url = clean_text(row.get("url"))
        image_url = clean_text(row.get("image_url"))
        description = clean_text(row.get("description"))
        category = clean_text(row.get("category"))
        rating_text = clean_text(row.get("rating"))

        missing = [
            label
            for label, value in (
                ("brand", brand),
                ("reference", reference),
                ("url", url),
                ("image_url", image_url),
                ("description", description),
                ("category", category),
                ("rating", rating_text),
            )
            if not value
        ]
        if not name or missing:
            raise ValueError(
                f"Row {row_number + 2} needs values for: "
                + ", ".join(["name"] if not name else [])
                + (", " if not name and missing else "")
                + ", ".join(missing)
            )
        if category not in ALLOWED_CATEGORIES:
            raise ValueError(
                f"Row {row_number + 2} has unsupported category {category!r}. "
                f"Use one of: {', '.join(sorted(ALLOWED_CATEGORIES))}."
            )
        try:
            rating = int(rating_text)
        except ValueError as error:
            raise ValueError(f"Row {row_number + 2} rating must be an integer from 1 to 5.") from error
        if rating < 1 or rating > 5:
            raise ValueError(f"Row {row_number + 2} rating must be from 1 to 5.")

        parsed_url = urlparse(url)
        parsed_image_url = urlparse(image_url)
        if parsed_url.scheme != "https" or parsed_url.hostname != "parasalma.ma":
            raise ValueError(f"Row {row_number + 2} has an invalid source URL.")
        if parsed_image_url.scheme not in {"http", "https"} or not parsed_image_url.hostname:
            raise ValueError(f"Row {row_number + 2} has an invalid image URL.")

        records.append(
            {
                "brand": brand,
                "name": name,
                "category": category,
                "price": float(clean_price(row["price"])),
                "old_price": None,
                "rating": rating,
                "description": description,
                "image_url": image_url,
                "images": [image_url],
                "is_bestseller": False,
                "source_reference": reference,
                "source_url": url,
                "source_availability": clean_text(row.get("availability")) or None,
            }
        )
    return records


def upload(frame: pd.DataFrame) -> None:
    load_dotenv(DIRECTORY / ".env")
    import os

    supabase_url = os.getenv("SUPABASE_URL", "").strip()
    supabase_key = os.getenv("SUPABASE_KEY", "").strip()
    table_name = os.getenv("SUPABASE_TABLE", "products").strip()
    schema_ready = os.getenv("PRODUCTS_IMPORT_SCHEMA_READY", "").lower() == "true"

    if not supabase_url or not supabase_key:
        raise ValueError("Set SUPABASE_URL and SUPABASE_KEY in beautys-scraper/.env.")
    if not schema_ready:
        raise ValueError(
            "Apply the product source-fields migration, then set "
            "PRODUCTS_IMPORT_SCHEMA_READY=true in .env."
        )

    records = validated_upload_records(frame)
    client = create_client(supabase_url, supabase_key)
    for start in range(0, len(records), 100):
        batch = records[start : start + 100]
        client.table(table_name).upsert(
            batch, on_conflict="source_reference"
        ).execute()
        print(f"Uploaded or updated {min(start + len(batch), len(records))}/{len(records)}.")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Clean the sample workbook and optionally upload reviewed rows."
    )
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument(
        "--upload",
        action="store_true",
        help="Upsert reviewed rows into Supabase. Without this flag, no database writes occur.",
    )
    args = parser.parse_args()

    cleaned = clean_products(args.input)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    cleaned.to_csv(args.output, index=False, encoding="utf-8-sig")
    print(f"Saved {len(cleaned)} cleaned product(s) to {args.output}")
    if args.upload:
        upload(cleaned)
    else:
        print("No Supabase writes performed. Review category and rating before --upload.")


if __name__ == "__main__":
    main()
