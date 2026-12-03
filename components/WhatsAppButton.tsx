import { MessageCircle } from "lucide-react";

export default function WhatsAppButton() {
  const phoneNumber = "212695338801";
  const message = "مرحباً، لدي استفسار بخصوص منتجات متجركم.";

  return (
    <a
      href={`https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 bg-[#25D366] text-white p-4 rounded-full shadow-lg hover:bg-[#128C7E] transition-all duration-300 z-50 flex items-center justify-center hover:scale-110"
      aria-label="Contactez-nous sur WhatsApp"
    >
      <MessageCircle className="w-8 h-8" />
    </a>
  );
}
