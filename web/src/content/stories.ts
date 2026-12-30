import type { Story } from "./types";

/*
 * Spec 044 · eight real stories, retold in our own words from the public site
 * More with Erasmus+ (Jakub, 27 and 29 Dec 2026). A stand-in: they will be
 * replaced, and nothing here may be published without the consent of the
 * people and projects. Facts come only from the page in `source`; the present
 * tense keeps the telling alive and does not guess anyone's gender.
 *
 * A story is five words: the name and the key of every line. The key stands
 * between asterisks and opens into the next part; `word` is how it reads on
 * its own at the end, `note` what it stands for there.
 */
const site = "https://morewitherasmus.eu/stories/";
export const stories: Story[] = [
  {
    id: "sergio", name: "Sergio", where: "Řím a\u00a0Brusel", year: "2017", countries: ["it", "be"],
    grounds: ["sun", "teal", "coral", "violet", "orange"], wide: ["films/studenti", "28%"], photo: ["ph-youth", "Mladí lidé na setkání", "50% 40%"],
    note: "Od prvních slov k\u00a0vlastní organizaci",
    turns: [
      { line: "V\u00a0Římě najednou chybí *slova*.", text: "Píše se rok 2017 a\u00a0Sergio začíná studovat v\u00a0Římě. Ví přesně, co chce říct. Jen to neumí říct anglicky.", note: "Chybějí hned první týden v\u00a0Římě" },
      { line: "Nemusíš mluvit dokonale. Stačí to *zkusit*.", word: "zkusit", text: "Pomáhá základní angličtina, ruce a\u00a0cokoliv, co člověka zrovna napadne. Strach z\u00a0chyb po čase zeslábne.", note: "Stačí, i\u00a0když to není dokonalé" },
      { line: "Celá Evropa je jedna velká *třída*.", text: "Přicházejí výměny mládeže a\u00a0kurzy v\u00a0dalších zemích, až po Gruzii a\u00a0Arménii. Pokaždé noví lidé a\u00a0společný úkol. K\u00a0angličtině přibývá italština.", note: "Od Itálie až po Arménii" },
      { line: "Dnes otevírá cestu *ostatním*.", word: "ostatní", text: "V\u00a0Bruselu vede Brussels Nexo a\u00a0připravuje evropské projekty. Kdysi byla potřeba příležitost. Dnes je pomáhá vytvářet dalším.", note: "Pro ně teď připravuje projekty" },
    ],
    play: { ask: "Dotkni se slova a\u00a0přelož si ho.", end: "Šest slov a\u00a0už se domluvíš." },
    source: `${site}from-language-barriers-to-leading-projects-across-europe/`,
  },
  {
    id: "ostrov", name: "Ostrov", where: "Švédsko a\u00a0dalších pět zemí", year: "2026", countries: ["se", "nl", "es", "ro", "gr", "tr"],
    grounds: ["teal", "orange", "green", "sun", "violet"], wide: ["films/rotoped", "62%"], photo: ["ph-workshop", "Mistr ukazuje učni postup v\u00a0dílně", "42% 50%"],
    note: "Hra, ve které žáci vedou firmu",
    turns: [
      { line: "Škola dostává vlastní *ostrov*.", word: "Eco-Isle", text: "Jmenuje se Eco-Isle a\u00a0existuje jen na obrazovce. Žáci odborných škol na něm vedou firmu. Vymyslelo ho sedm organizací ze šesti zemí.", note: "Tak se ten ostrov jmenuje" },
      { line: "Jak vydělat a\u00a0nic *nezničit*?", text: "Stavba, výroba, doprava, turismus, pohostinství. Každé rozhodnutí něco vydělá a\u00a0něco si vezme od přírody.", note: "Vydělat, a\u00a0přitom myslet na přírodu" },
      { line: "Z\u00a0cvičení je *elektřina*.", text: "V\u00a0soutěžích v\u00a0roce 2026 žáci představují vlastní nápady: elektřinu z\u00a0cvičení, dopravu s\u00a0menšími emisemi nebo chytřejší zemědělství.", note: "Jeden z\u00a0nápadů, které vymysleli žáci" },
      { line: "Hrát teď může každá *škola*.", text: "Hra i\u00a0příručka pro učitele jsou volně dostupné. Můžou s\u00a0nimi učit i\u00a0školy, které v\u00a0projektu nebyly.", note: "Hra i\u00a0příručka jsou volně dostupné" },
    ],
    play: { ask: "Rozmísti pět firem tak, aby se ostrov nepřevrhl.", end: "Ostrov drží. Firma i\u00a0příroda taky." },
    source: `${site}turning-green-challenges-into-businessopportunities/`,
  },
  {
    id: "anne", name: "Anne", where: "Brusel, Finsko, Německo a\u00a0Itálie", year: "2002", countries: ["be", "fi", "de", "it"],
    grounds: ["coral", "sun", "violet", "teal", "green"], wide: ["films/debata", "24%"], photo: ["ph-study-group", "Studenti u\u00a0jednoho stolu", "50% 50%"],
    note: "Matematika, která otevřela hranice",
    turns: [
      { line: "Do třídy v\u00a0Bruselu přichází *Evropa*.", text: "Anne učí matematiku na střední škole, kde pro řadu žáků cestování není samozřejmost. Od roku 2002 je propojuje se školami ve Finsku, Německu a\u00a0Itálii.", note: "Přichází rovnou do třídy" },
      { line: "Parlament *bez tlumočníků*.", text: "Žáci si zkoušejí Evropský parlament. Ve škole mluví francouzsky a\u00a0doma často ještě jinak. Tady musí svůj názor obhájit anglicky.", note: "Každý mluví sám za sebe" },
      { line: "Nejdřív tréma. Nakonec *dohoda*.", text: "Někteří se zpočátku bojí mluvit i\u00a0potkat cizí lidi. Na konci debatují, smějí se a\u00a0hledají kompromis. Demokracie už není jen slovo v\u00a0učebnici.", note: "Najdou ji žáci sami" },
      { line: "Z\u00a0kolegů jsou *přátelé*.", text: "Anne je dnes v\u00a0důchodu. Zůstala přátelství i\u00a0vzpomínka na Vánoce ve Finsku a\u00a0na žáky, kteří se vraceli hrdí na to, co dokázali.", note: "Jedny Vánoce jsou i\u00a0ve Finsku" },
    ],
    play: { ask: "Přejeď po lavicích a\u00a0získej pro návrh většinu.", end: "Většina je pro. Návrh prošel." },
    source: `${site}bringing-europe-into-my-classroom/`,
  },
  {
    id: "hlasy", name: "Hlasy", where: "Španělsko a\u00a0dalších pět zemí", year: "2020", countries: ["es", "fr", "gr", "it", "pt", "si"],
    grounds: ["violet", "coral", "sun", "azure", "teal"], wide: ["films/pratele", "50%"], photo: ["ph-friends-evening", "Lidé si večer povídají", "50% 50%"],
    note: "Příběhy žen, které začínaly znovu",
    turns: [
      { line: "Šedesát sedm žen *vypráví*.", text: "Každá se přestěhovala do nové země. Osm organizací ze šesti zemí se jich ptá, co jim pomohlo a\u00a0co je brzdilo.", note: "Šedesát sedm žen o\u00a0nové zemi" },
      { line: "Na to se musí umět *poslouchat*.", text: "Do cesty se staví jazyk, úřední status i\u00a0to, jestli člověk v\u00a0nové zemi někoho zná. Dohromady je to víc než každá překážka zvlášť.", note: "Začíná tím každá pomoc" },
      { line: "Z\u00a0vyprávění je *mapa*.", text: "Jejich zkušenosti jsou na interaktivní mapě. Procházet ji můžou studenti, učitelé i\u00a0lidé, kteří s\u00a0migranty pracují.", note: "Projít si ji může každý" },
      { line: "Teď se z\u00a0ní učí *univerzity*.", text: "Vznikl on-line kurz o\u00a0osmi částech a\u00a0doporučení pro školy i\u00a0úřady. Budoucí profesionálové díky nim víc rozumějí tomu, čím nově příchozí procházejí.", note: "Kurz má osm částí" },
    ],
    play: { ask: "Podrž slovo, dokud nezazní naplno.", end: "Teď je slyšet." },
    source: `${site}voices-of-immigrant-women-bringing-lived-experiences-into-more-inclusive-education/`,
  },
  {
    id: "rebecca", name: "Rebecca", where: "Marseille a\u00a0Brusel", year: "2020", countries: ["fr", "be"],
    grounds: ["orange", "teal", "sun", "coral", "violet"], wide: ["films/marseille", "30%"], photo: ["ph-lookout", "Přátelé sedí na skále nad mořem", "42% 60%"],
    note: "Každý půlrok jiná země",
    turns: [
      { line: "Každý půlrok zase *od začátku*.", text: "Rebecca studuje magisterský program Erasmus Mundus. S\u00a0každým semestrem přichází jiná země, nová univerzita, noví lidé a\u00a0někdy i\u00a0nový jazyk.", note: "Nové město každý semestr" },
      { line: "Pak přijde covid a\u00a0všude je *zavřeno*.", text: "Cestovat skoro nejde, poznávat lidi taky ne. Právě tehdy se objeví Evropský sbor solidarity, který dobrovolníkům hradí bydlení a\u00a0dává kapesné.", note: "Ale jedna cesta zůstala" },
      { line: "Půl roku *v\u00a0Marseille*.", word: "Marseille", text: "V\u00a0roce 2021 pomáhá v\u00a0organizaci Eurocircle s\u00a0projekty o\u00a0evropském občanství. Učí se je vést, domluvit se s\u00a0lidmi odevšad a\u00a0zlepšuje si francouzštinu.", note: "Šest měsíců dobrovolnictví" },
      { line: "Z\u00a0toho všeho je dnes *práce*.", text: "Rebecca se v\u00a0Bruselu věnuje evropským záležitostem. Přecházet mezi zeměmi, kulturami a\u00a0jazyky patří ke každému dni.", note: "V\u00a0Bruselu, napříč zeměmi" },
    ],
    play: { ask: "Cedule se houpe. Dotkni se jí, až bude rovně.", end: "Otevřeno. Jede se do Marseille." },
    source: `${site}building-my-european-path-from-study-abroad-to-a-career-in-brussels/`,
  },
  {
    id: "baterie", name: "Baterie", where: "Česko a\u00a0dalších deset zemí", year: "4\u00a0roky", countries: ["cz", "at", "be", "fi", "ie", "it", "no", "pt", "ro", "si", "se"],
    grounds: ["green", "violet", "orange", "sun", "azure"], wide: ["films/nabijeni", "66%"], photo: ["ph-team-table", "Kolegové se sklánějí nad společným stolem", "50% 40%"],
    note: "Povolání, která teprve vznikají",
    turns: [
      { line: "Práce, na kterou ještě není *škola*.", text: "Baterie mění auta i\u00a0energetiku a\u00a0vznikají nová povolání. Projekt ALBATTS zjišťuje, co v\u00a0nich budou lidé potřebovat umět.", note: "Musí stihnout to, co už mění průmysl" },
      { line: "Nejdřív se musí *nabít* hlavy.", text: "Čtyři roky se u\u00a0jednoho stolu scházejí firmy, školy a\u00a0další partneři z\u00a0jedenácti zemí. Skládají přehled povolání a\u00a0dovedností.", note: "Hlavy, ne jen auta" },
      { line: "Z\u00a0povolání jsou *karty*.", text: "Každá popisuje, co je potřeba umět. K\u00a0nim vznikají osnovy a\u00a0výukové materiály, které si škola vezme a\u00a0upraví podle sebe.", note: "Na každé je, co je potřeba umět" },
      { line: "U\u00a0toho stolu sedí i\u00a0*Česko*.", text: "Je jednou z\u00a0jedenácti zemí projektu. Výsledky používají i\u00a0ve Francii, Německu a\u00a0Španělsku, které v\u00a0něm nebyly.", note: "Jedna z\u00a0jedenácti zemí" },
    ],
    play: { ask: "Drž baterii, dokud nebude plná.", end: "Sto procent. Může se jet." },
    source: `${site}albatts-battery-skills/`,
  },
  {
    id: "inzenyri", name: "Inženýři", where: "Irsko a\u00a0další čtyři země", year: "200\u00a0studentů", countries: ["ie", "es", "pt", "fr", "dk"],
    grounds: ["azure", "sun", "teal", "coral", "green"], wide: ["films/poslucharna", "38%"], photo: ["ph-library", "Tři studenti s\u00a0knihami v\u00a0knihovně", "50% 40%"],
    note: "Technika, která myslí dál",
    turns: [
      { line: "Nestačí, že to *funguje*.", text: "Budoucí inženýři se učí ptát i\u00a0na další věci: co řešení udělá s\u00a0přírodou, jestli se vyplatí a\u00a0komu pomůže.", note: "To je teprve začátek" },
      { line: "Neplýtvej. Drž se *nákresu*.", word: "nákres", text: "Udržitelnost tu není předmět navíc. Patří do každého úkolu, od výběru materiálu až po rozhodnutí, jestli se to má vůbec stavět.", note: "Ani o\u00a0kousek materiálu víc" },
      { line: "Do školy jdou nejdřív *učitelé*.", text: "Školením jich projde čtyřicet. Nový přístup si pak vyzkouší přes dvě stě studentů v\u00a0Irsku, Španělsku, Portugalsku a\u00a0Francii.", note: "Čtyřicet jich prošlo školením" },
      { line: "Vejde se to do každého *předmětu*.", word: "předmět", text: "Čtyři moduly a\u00a0cvičení ve čtyřech jazycích se dají vložit do hotové výuky. Studium kvůli nim nikdo nemusí stavět znovu.", note: "Čtyři moduly ve čtyřech jazycích" },
    ],
    play: { ask: "Jezdi nožem po kusu, až sedne na obrys.", end: "Sedí. A\u00a0nic nepřišlo nazmar." },
    source: `${site}engineering-education-for-a-greener-more-competitiveeurope/`,
  },
  {
    id: "zpravy", name: "Zprávy", where: "Bulharsko a\u00a0další tři země", year: "2022", countries: ["bg", "at", "ro", "be"],
    grounds: ["sun", "violet", "orange", "teal", "coral"], wide: ["films/tablety", "22%"], photo: ["ph-map-pins", "Mapa na stole", "50% 50%"],
    note: "Kurz, ve kterém se učí nevěřit všemu",
    turns: [
      { line: "Do kurzu až od *pětapadesáti*.", word: "55+", text: "Zprávy, úřady i\u00a0debaty se stěhují na internet. Information Matters učí starší lidi vyznat se v\u00a0tom, co tam čtou.", note: "Kurz je pro lidi od 55\u00a0let" },
      { line: "Věřit, nebo *ověřit*?", text: "Účastníci trénují, jak posoudit zdroj, poznat zavádějící obsah a\u00a0pochopit, proč jim telefon ukazuje právě tohle.", note: "Nejdřív zdroj, potom závěr" },
      { line: "Zkouší to přes *čtyři sta* lidí.", word: "400 lidí", text: "V\u00a0roce 2024 se kurz rozjíždí v\u00a0Bulharsku, Rakousku a\u00a0Rumunsku. Zapojuje se do něj víc než 170 lektorů.", note: "Tolik jich prošlo kurzem" },
      { line: "Kurz skončí. Zvyk ptát se *zůstane*.", text: "Materiály jsou v\u00a0angličtině, bulharštině, němčině a\u00a0rumunštině. Učit podle nich můžou lektoři i\u00a0knihovníci dál.", note: "Zvyk ptát se, odkud to je" },
    ],
    play: { ask: "Posviť si na titulek.", end: "A\u00a0hned to zní jinak." },
    source: `${site}information-matters-preparing-citizens-to-navigate-europes-information-landscape/`,
  },
];
export const getStory = (id: string) => stories.find((story) => story.id === id);
/** The first sentence of a story, for the places that show only one. */
export const firstLine = (story: Story) => story.turns[0].line.replaceAll("*", "");
