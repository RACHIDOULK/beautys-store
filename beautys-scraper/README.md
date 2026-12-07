# Beautys product scraper

The default run fetches the catalogue and enriches only the first three products.
The current catalogue page has no pagination links, so the script will not invent
pages or discover products outside that page.

## Setup (PowerShell)

```powershell
cd beautys-scraper
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

In Command Prompt, activate with `.venv\Scripts\activate.bat`.

## Sample and review

```powershell
python scraper.py
python clean_and_upload.py
```

Open `raw_products.xlsx` and `cleaned_products.csv` to review the extracted
names, brands, prices, references, URLs, images, and descriptions. Category and
rating are left for review when the source does not provide them.

The explicit `--full` option processes every product link on discovered catalogue
pages. It still obeys `robots.txt` and waits between requests.

## Supabase

The uploader is opt-in. Before using `--upload`, apply the migration
`supabase/migrations/20261207210000_add_external_product_source_fields.sql`,
set a private service-role key in `.env`, set
`PRODUCTS_IMPORT_SCHEMA_READY=true`, and fill valid `category` and `rating`
values in the cleaned CSV. Never commit `.env` or use a publishable/anon key for
imports.

```powershell
python clean_and_upload.py --upload
```
