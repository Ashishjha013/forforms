import Link from "next/link";
import { ForFormsBrand } from "~/components/forforms";
import { AlloyEmblem, CityCover } from "~/components/night-city";
import { DepthScene } from "~/components/depth-scene";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="city-auth">
      <header className="city-nav">
        <Link href="/" aria-label="ForForms home">
          <ForFormsBrand />
        </Link>
        <span className="city-product">Form workspace</span>
      </header>
      <DepthScene as="main" className="city-entry">
        <CityCover />
        <section className="city-access" aria-label="Account access">
          <div className="city-access-inner">
            <div className="city-access-crest" aria-hidden="true">
              <AlloyEmblem />
            </div>
            {children}
          </div>
        </section>
      </DepthScene>
    </div>
  );
}
