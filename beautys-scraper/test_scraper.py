import unittest

from bs4 import BeautifulSoup

from scraper import catalogue_items


class CatalogueParsingTests(unittest.TestCase):
    def test_extracts_name_price_and_reference(self) -> None:
        html = """
        <div class="seo-content">
          <ul>
            <li><a href="/produit/cerave-baume">CeraVe Baume Hydratant</a> — 91,20 DH</li>
          </ul>
        </div>
        """

        products = catalogue_items(BeautifulSoup(html, "html.parser"))

        self.assertEqual(len(products), 1)
        self.assertEqual(products[0]["name"], "CeraVe Baume Hydratant")
        self.assertEqual(products[0]["price_text"], "91,20")
        self.assertEqual(products[0]["reference"], "cerave-baume")


if __name__ == "__main__":
    unittest.main()
