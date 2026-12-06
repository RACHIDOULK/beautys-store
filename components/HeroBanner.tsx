import Image from "next/image";

export default function HeroBanner() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="relative w-full h-[450px] rounded-2xl overflow-hidden bg-gray-100 flex items-center">
        <div className="z-10 px-8 md:px-16 md:w-1/2">
          <span className="bg-black text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest mb-4 inline-block">
            Nouvelle Collection
          </span>
          <h2 className="text-4xl md:text-6xl font-serif font-bold text-gray-900 mb-4 leading-tight">
            L&apos;Art de la <br /> <span className="text-pink-600 italic">Beauté</span>
          </h2>
          <p className="text-gray-600 mb-8 text-sm md:text-base max-w-sm">
            Découvrez notre sélection exclusive de produits de soin authentiques pour sublimer votre peau au quotidien.
          </p>
          <button type="button" className="bg-black text-white px-8 py-3 rounded-full font-bold text-sm hover:bg-gray-800 transition-colors duration-300 shadow-lg">
            Découvrir la collection
          </button>
        </div>

        <div className="hidden md:block absolute right-0 top-0 h-full w-1/2">
          <Image
            src="https://images.unsplash.com/photo-1617897903246-719242758050?q=80&w=1000&auto=format&fit=crop"
            alt="Beauty Products"
            className="object-cover"
            fill
            sizes="50vw"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-r from-gray-100 via-transparent to-transparent"></div>
        </div>
      </div>
    </div>
  );
}