import PublicCadreService from "./PublicCadreService";
import PublicHeader from "./PublicHeader";
import  PublicHero from "./PublicHero";
import "./PublicHome.css";
import PublicFooter from "./PublicFooter";

const PublicHome = () => {
  return (
    <main className="public-home px-[var(--vs-space-4)] sm:px-[var(--vs-space-6)] lg:px-[var(--vs-space-2)]4">
      <div className="h-17">
        <PublicHeader />
      </div>

      <section className=" px-[var(--vs-space-6)] sm:px-[var(--vs-space-8)] ">
        <PublicHero />
        <PublicCadreService />
        <PublicFooter/>
      </section>
    </main>
  );
};

export default PublicHome;