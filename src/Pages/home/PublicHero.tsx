import Btncomponents from "./Btncomponents";
import "./PublicHome.css";

const PublicHero = () => {
  return (
    <section className=" grid grid-cols-1 lg:grid-cols-2 gap-[var(--vs-space-4)] lg:gap-[var(--vs-space-8)] my-[var(--vs-space-1)]6 p-[var(--vs-space-4)] lg:py-[var(--vs-space-12)] ">
      <div className="flex flex-col justify-end items-center lg:items-start gap-[var(--vs-space-5)]">
        <h1 className="text-6xl flex items-center lg:items-start  text-[color:var(--vs-color-palette-black)]!  ">
          Votre boutique en ligne, simplement
        </h1>
        <p className="text-[length:var(--vs-font-size-17)]! text-[color:var(--vs-color-palette-black)] ">
          Créez votre boutique, présentez vos produits et suivez votre activité
          depuis un espace conçu pour vous accompagner au quotidien.
        </p>

        <div className="flex flex-wrap gap-[var(--vs-space-4)]">
          <Btncomponents to="/signup" label="Créer votre compte" />
          <Btncomponents to="/#fonctionnalites" label="Découvrir les fonctionnalités" />
        </div>
      </div>
      <div>
        <img
          src="/HeroImage.webp"
          alt=""
          width={1600}
          height={978}
          fetchPriority="high"
          decoding="async"
        />
      </div>
    </section>
  );
};

export default PublicHero;
