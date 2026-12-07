import unittest

import pandas as pd

from clean_and_upload import clean_price, clean_text, validated_upload_records


class ProductCleanupTests(unittest.TestCase):
    def test_converts_moroccan_decimal_prices(self) -> None:
        self.assertEqual(clean_price("91,20 DH"), "91.20")
        self.assertEqual(clean_price("1.234,56 DH"), "1234.56")

    def test_removes_trailing_stock_label_from_name(self) -> None:
        self.assertEqual(clean_text("CeraVe Baume Stock limité"), "CeraVe Baume")

    def test_rejects_upload_rows_without_manual_category_and_rating(self) -> None:
        frame = pd.DataFrame(
            [
                {
                    "name": "CeraVe Baume Hydratant",
                    "brand": "CeraVe",
                    "price": "91.20",
                    "reference": "BP002399",
                    "url": "https://parasalma.ma/produit/cerave-baume",
                    "image_url": "https://parasalma.ma/media/item.webp",
                    "description": "Description",
                    "category": "",
                    "rating": "",
                }
            ]
        )

        with self.assertRaisesRegex(ValueError, "category, rating"):
            validated_upload_records(frame)


if __name__ == "__main__":
    unittest.main()
