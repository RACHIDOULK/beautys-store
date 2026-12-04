import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-black text-white mt-20">
      <div className="container mx-auto px-4 py-16 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <h2 className="font-bold text-sm mb-4 uppercase tracking-wider">Aide</h2>
          <ul className="space-y-2 text-xs text-gray-400">
            <li><Link href="#" className="hover:text-white transition">FAQ</Link></li>
            <li><Link href="#" className="hover:text-white transition">Moyens de paiement</Link></li>
            <li><Link href="#" className="hover:text-white transition">Conditions de livraison</Link></li>
            <li><Link href="#" className="hover:text-white transition">Retourner un produit</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-bold text-sm mb-4 uppercase tracking-wider">Mon Compte</h2>
          <ul className="space-y-2 text-xs text-gray-400">
            <li><Link href="/account" className="hover:text-white transition">Mon compte</Link></li>
            <li><Link href="/account" className="hover:text-white transition">Mes commandes</Link></li>
            <li><Link href="#" className="hover:text-white transition">Mes favoris</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-bold text-sm mb-4 uppercase tracking-wider">À propos</h2>
          <ul className="space-y-2 text-xs text-gray-400">
            <li><Link href="#" className="hover:text-white transition">Qui sommes-nous ?</Link></li>
            <li><Link href="#" className="hover:text-white transition">Nos engagements</Link></li>
            <li><Link href="#" className="hover:text-white transition">Nos magasins</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-bold text-sm mb-4 uppercase tracking-wider">Contact</h2>
          <ul className="space-y-2 text-xs text-gray-400">
            <li><a href="mailto:contact@beautys.ma" className="hover:text-white transition">contact@beautys.ma</a></li>
            <li><a href="tel:+212695338801" className="hover:text-white transition">+212 6 95 33 88 01</a></li>
            <li>Salé, Maroc</li>
          </ul>
          <div className="flex gap-4 mt-6 text-xs text-gray-300" aria-label="Réseaux sociaux">
            <span className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center" aria-label="Facebook">f</span>
            <span className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center" aria-label="LinkedIn">in</span>
            <span className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center" aria-label="Instagram">ig</span>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-800 py-6 text-center text-[10px] text-gray-500">
        <p>© 2026 Beautys Morocco. Tous droits réservés. Fait avec passion au Maroc 🇲🇦</p>
      </div>
    </footer>
  );
}
