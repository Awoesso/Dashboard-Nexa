import { Plus } from "lucide-react";

import PublicSectionHeading from "./PublicSectionHeading";
import { reveal } from "./reveal";

const QUESTIONS = [
  {
    question: "Faut-il des compétences techniques ?",
    answer:
      "Non. Vous remplissez un formulaire, vous ajoutez une photo et un prix, le produit est en ligne. Aucune ligne de code, aucune installation.",
  },
  {
    question: "Puis-je gérer ma boutique depuis mon téléphone ?",
    answer:
      "Oui. Les écrans sont pensés d’abord pour un téléphone, y compris avec une connexion lente : moins d’images à charger et des pages légères.",
  },
  {
    question: "Comment savoir ce que j’ai réellement encaissé ?",
    answer:
      "La page Finances distingue le montant affiché, le montant encaissé, ce qui est encore en attente et ce qui a été annulé ou retourné. Le cash à la livraison n’est compté qu’après remise du colis.",
  },
  {
    question: "Mes données et celles de mes clients sont-elles protégées ?",
    answer:
      "Chaque boutique n’est accessible qu’à son propriétaire. Les noms des clients sont anonymisés dans les analyses, et le coût d’achat de vos produits n’est jamais public.",
  },
  {
    question: "Combien de temps pour ouvrir ma boutique ?",
    answer:
      "Quelques minutes : créer le compte, nommer la boutique, publier un premier produit. Vous pouvez compléter le reste plus tard.",
  },
];

const PublicFaq = () => (
  <section
    id="faq"
    aria-labelledby="public-faq-title"
    className="scroll-mt-20 border-t border-[color:var(--public-hairline)] py-[var(--vs-space-8)] sm:py-[var(--vs-space-12)]"
  >
    <div className="grid grid-cols-1 gap-[var(--vs-space-6)] sm:gap-[var(--vs-space-8)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-[var(--vs-space-12)]">
      <PublicSectionHeading
        id="public-faq-title"
        eyebrow="Questions fréquentes"
        title="Les réponses avant de commencer"
      />

      <div className="flex min-w-0 flex-col">
        {QUESTIONS.map((item, index) => (
          <details
            key={item.question}
            {...reveal(index + 1)}
            className="public-faq-item border-b border-[color:var(--public-hairline)] py-[var(--vs-space-4)]"
          >
            <summary className="flex cursor-pointer list-none items-start justify-between gap-[var(--vs-space-4)] text-[length:var(--vs-font-size-15)] font-medium text-balance text-[color:var(--public-ink)] marker:content-none">
              <span className="min-w-0">{item.question}</span>
              <Plus
                aria-hidden="true"
                size={18}
                className="public-faq-icon mt-0.5 shrink-0"
              />
            </summary>
            <p className="public-faq-answer mt-[var(--vs-space-3)] pr-[var(--vs-space-2)] text-[length:var(--vs-font-size-15)] leading-6 text-[color:var(--public-muted)] sm:pr-[var(--vs-space-6)]">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </div>
  </section>
);

export default PublicFaq;
