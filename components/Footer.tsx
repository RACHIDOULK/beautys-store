import Link from "next/link";
import { Mail, Phone, MapPin } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-gray-100 mt-20 pt-12 pb-8">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        <div>
          <h3 className="text-lg font-bold text-gray-900 mb-4 font-serif tracking-widest">BEAUTYS</h3>
          <p className="text-sm text-gray-500 leading-relaxed">
            Votre destination beauté au Maroc. Des produits authentiques, sélectionnés avec soin pour sublimer votre peau.
          </p>
        </div>

        <div>
          <h4 className="font-bold text-gray-900 mb-4">Liens rapides</h4>
          <ul className="space-y-2 text-sm text-gray-600">
            <li><Link href="/" className="hover:text-pink-600">Accueil</Link></li>
            <li><Link href="/?category=Soin" className="hover:text-pink-600">Soins</Link></li>
            <li><Link href="/?category=Parfums" className="hover:text-pink-600">Parfums</Link></li>
            <li><Link href="/cart" className="hover:text-pink-600">Mon Panier</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-gray-900 mb-4">Aide</h4>
          <ul className="space-y-2 text-sm text-gray-600">
            <li><Link href="#" className="hover:text-pink-600">Politique de retour</Link></li>
            <li><Link href="#" className="hover:text-pink-600">Livraison &amp; Paiement</Link></li>
            <li><Link href="#" className="hover:text-pink-600">Conditions générales</Link></li>
            <li><Link href="#" className="hover:text-pink-600">FAQ</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-gray-900 mb-4">Contact</h4>
          <ul className="space-y-3 text-sm text-gray-600">
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-pink-600" />
              <span>+212 6 95 33 88 01</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-pink-600" />
              <span>contact@beautys.ma</span>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-pink-600" />
              <span>Salé, Maroc</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="container mx-auto px-4 border-t border-gray-200 pt-6 text-center text-xs text-gray-400 flex flex-col md:flex-row justify-between items-center">
        <p>© {new Date().getFullYear()} Beautys Morocco. Tous droits réservés.</p>
        <p className="mt-2 md:mt-0">Paiement à la livraison disponible 🇲🇦</p>
      </div>
    </footer>
  );
}
