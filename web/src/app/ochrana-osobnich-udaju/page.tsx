import type { Metadata } from "next";
import Link from "next/link";
import { NextPage } from "@/components/next/NextPage";
import { PageIntro } from "@/components/pages/PageIntro";
import { PRIVACY_VERSION } from "@/lib/contacts/schema";
import s from "@/components/pages/Prose.module.css";
import p from "./privacy.module.css";

export const metadata: Metadata = {
  title: "Ochrana osobních údajů",
};

function Todo({ children }: { children: React.ReactNode }) {
  return <span className={s.todo}>{children}</span>;
}

export default function PrivacyPage() {
  return (
    <main id="main">
      <PageIntro
        title="Tvoje údaje, tvoje volba."
        lines={["Tvoje údaje,", "tvoje volba."]}
        tall={["Tvoje", "údaje,", "tvoje", "volba."]}
        ground="azure"
        lead="Jak zacházíme s&nbsp;údaji z&nbsp;formuláře Sdílet příběh."
      />
      <ol className={p.route} aria-label="Cesta tvých údajů">
        <li data-ground="sun">
          <strong>Vyplníš formulář.</strong>
          <span>Pošleš jen to, co sám vybereš: příběh, zájem o&nbsp;výjezd nebo dotaz školy.</span>
        </li>
        <li data-ground="coral">
          <strong>Přečte ho redakce.</strong>
          <span>Odpoví ti nebo s&nbsp;tebou připraví příběh. Údaje neprodáváme.</span>
        </li>
        <li data-ground="teal">
          <strong>Pak je smažeme.</strong>
          <span>Po skončení kampaně, nebo hned, jak souhlas odvoláš.</span>
        </li>
      </ol>
      <div className={s.body} data-ground="ink" data-head="ink">
        <p className={s.draft} role="note">
          Návrh textu k&nbsp;právnímu posouzení. Před spuštěním webu ho musí
          schválit vydavatel a&nbsp;jeho pověřenec pro ochranu osobních údajů.
          Zvýrazněné části doplní vydavatel.
        </p>

        <nav className={p.toc} aria-label="Na této stránce">
          <a href="#spravce">Správce</a>
          <a href="#udaje">Jaké údaje</a>
          <a href="#proc">Proč</a>
          <a href="#jak-dlouho">Jak dlouho</a>
          <a href="#pristup">Kdo má přístup</a>
          <a href="#prava">Tvoje práva</a>
        </nav>

        <section className={s.section} id="spravce">
          <h2>Správce</h2>
          <div className={s.text}>
            <p>
              Správcem osobních údajů je <Todo>název, sídlo a&nbsp;IČO vydavatele</Todo>.
              Kontakt na pověřence pro ochranu osobních údajů:{" "}
              <Todo>e-mail pověřence</Todo>.
            </p>
          </div>
        </section>

        <section className={s.section} id="udaje">
          <h2>Jaké údaje zpracováváme</h2>
          <div className={s.text}>
            <ul>
              <li>Všichni: jméno, e-mail a&nbsp;zda chceš dostávat novinky.</li>
              <li>
                Sdílení příběhu: odkud a&nbsp;kam jsi vyjel(a), rok, typ pobytu, text
                příběhu a&nbsp;souhlas se zveřejněním.
              </li>
              <li>Zájem o&nbsp;výjezd: kdo jsi a&nbsp;kam by tě to táhlo.</li>
              <li>
                Školy a&nbsp;organizace: název organizace, role, telefon a&nbsp;zpráva.
              </li>
            </ul>
          </div>
        </section>

        <section className={s.section} id="proc">
          <h2>Proč a&nbsp;na jakém základě</h2>
          <div className={s.text}>
            <p>
              Údaje zpracováváme na základě tvého souhlasu (čl. 6 odst. 1
              písm. a) GDPR), abychom ti mohli odpovědět, připravit příběh ke
              zveřejnění nebo poslat informace k&nbsp;výročí. Novinky posíláme jen
              těm, kdo o&nbsp;ně požádali.
            </p>
          </div>
        </section>

        <section className={s.section} id="jak-dlouho">
          <h2>Jak dlouho</h2>
          <div className={s.text}>
            <p>
              Údaje uchováváme do konce kampaně k&nbsp;výročí, nejdéle do{" "}
              <Todo>datum, navrhujeme 31. 12. 2028</Todo>, nebo do odvolání
              souhlasu. Zveřejněné příběhy zůstávají na webu, dokud nás
              nepožádáš o&nbsp;jejich odstranění.
            </p>
          </div>
        </section>

        <section className={s.section} id="pristup">
          <h2>Kdo k&nbsp;nim má přístup</h2>
          <div className={s.text}>
            <p>
              Redakce výročí a <Todo>zpracovatel úložiště, např. poskytovatel CRM</Todo>.
              Údaje neprodáváme a&nbsp;nepředáváme dalším stranám pro marketing.
            </p>
          </div>
        </section>

        <section className={s.section} id="prava">
          <h2>Tvoje práva</h2>
          <div className={s.text}>
            <p>
              Máš právo na přístup k&nbsp;údajům, jejich opravu, výmaz, omezení
              zpracování a&nbsp;přenositelnost. Souhlas můžeš kdykoli odvolat
              e-mailem na <Todo>kontaktní e-mail</Todo>. Pokud nesouhlasíš se
              způsobem zpracování, můžeš podat stížnost u{" "}
              <a href="https://uoou.gov.cz/">Úřadu pro ochranu osobních údajů</a>.
            </p>
            <p>
              Verze textu: {PRIVACY_VERSION}.{" "}
              <Link href="/zapojte-se">Zpět na formulář</Link>
            </p>
          </div>
        </section>
      </div>
      <NextPage to="/zapojte-se" />
    </main>
  );
}
