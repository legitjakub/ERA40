# ERA40 — pracovní kontext pro Claude Code

Tento projekt je filmová digitální výstava ke 40 letům evropského programu Erasmus (1987–2027), Česko se připojilo v roce 1998. Aplikace je ve `web/`. Před úpravami přečti `web/AGENTS.md` a závazný `web/docs/DESIGN.md`.

## Co Jakub chce

Úvod a základní směr se mu líbí. Chce další řemeslné zlepšování, čistší a modernější provedení, ne restart. Nelíbila se mu dodatečná odjezdová tabule přes film ani první generická podoba podstránek. Tabule je odstraněna. Podstránky se mají vizuálně propojit s homepage. Web zahrnuje také získávání kontaktů a příběhů přes `/zapojte-se`.

Reference a jejich význam: `docs/04-top-10-references.md`, `web/docs/REFERENCE-NOTES.md` a `web/MOTION-REFERENCE-ANALYSIS.md`. Getty Tracing Art = orientace a redakční rytmus; Persepolis = filmový vstup a kapitoly; Inkwell = návaznost scén; Paper Planes = propojení lidí a míst. Přebírej principy a řemeslo, ne cizí vizuální identitu.

## Nezávisle přečtené podklady (14. 11. 2026)

Nový úplný kontext: `docs/private/codex-2026-11-14/CONTEXT.md` + tvůj `docs/private/2026-11-14-podklady-DZS.md`. ZIP obsahuje čtyři prezentace (100 slidů) a jeden DOCX, k tomu tři PDF (8 stran). Originály, úplné texty a obrazy zůstávají lokálně mimo Git. API ověřilo repozitář jako **PRIVATE**; dřívější předpoklad PUBLIC neplatí. Interní soubory přesto necommitovat.

Příští návaznost: `docs/era40-ai/motion/specs/007-interactive-impact.md`. Důraz na předání zkušenosti dalším lidem a neúčastníkům. Zachovat modelová označení; žádné smyšlené násobitele dopadu, termíny akcí ani automatické přebírání konceptových obrazů jako schválené identity. Jakubův novější pokyn autorizoval postupnou realizaci a průběžný push ověřených dávek do main.

## Skilly používané pro tento typ práce

Pro filmové/immersive weby nejprve načti `~/.claude/skills/cinematic-websites/SKILL.md`. Podle konkrétní úpravy použij nainstalované `awwwards`, `frontend-design`, oficiální `gsap-scrolltrigger`, `gsap-react`, `gsap-performance`, `react-best-practices` a `web-design-guidelines`. Výběr, zdroje a použití jsou v `web/docs/CREATIVE-SKILLS.md`.

Skilly pomáhají provedení. Nemění schválený brief ani identitu: Erasmus+ modrá, žlutá střídmě, lokální Roboto Flex, motiv Trasa, české texty a označené modelové příběhy. Nepřidávej efekty jen proto, že je skill umí.

## Koordinace a ověřování

- Aktuální rozdělení práce je v `web/docs/CLAUDE-COORDINATION.md`. Při souběhu s Codexem nepřepisuj jeho přidělené soubory a nespouštěj souběžný build/restart.
- Dev náhled je obvykle `http://127.0.0.1:3040`. Port 3000 je produkční sestava a bez buildu/restartu nemusí odpovídat zdrojům.
- Před předáním: build, lint, typecheck a prohlížečový průchod změněného chování. Podívej se na skutečné screenshoty při 1440 × 900 i 390 × 844. Ověř omezený pohyb a klávesnici.
- Jedna instance Lenisu, GSAP z `src/lib/gsap/setup.ts`, scény přes `useScene`. Zachovej sedm kapitol (Návrat zrušen 17. 12. 2026, D-037), kotvy a přímé odkazy.
- `web/data/` obsahuje osobní údaje. Nic z něj necommituj ani nemaž. Při QA používej oddělené testovací úložiště nebo mock.
- Lokální ukládání kontaktů není CRM ani rozesílka. Neprezentuj neimplementované externí služby jako funkční.
- Nenasazuj ani nepublikuj web bez Jakubova pokynu. Push ověřených dávek do `main` je povolený (Jakub 15. 11. 2026: „Yes, allow pushes“), až po review podle `docs/orchestration/ORCHESTRATION.md`. Neověřenou práci nepushuj.

## Kreativní vývoj: znalostní báze a skilly (od 14. 11. 2026)

Před každou kreativní nebo pohybovou úlohou:
1. Přečti `docs/era40-ai/README.md`, `docs/era40-ai/motion/MOTION.md`, `docs/era40-ai/decisions/decision-log.md` a `docs/era40-ai/references/creative-tools.md`. Při rešerši používej tento katalog aktivně: nejdřív otevři živé ukázky, porovnej desktop a mobil a rozliš pozorování od odhadu.
2. Použij projektové skilly v `.claude/skills/` v tomto pořadí:
   - `era40-reference-analyst` (nová reference),
   - `era40-motion-director` (specifikace),
   - **Jakubovo schválení**,
   - `era40-creative-developer`,
   - `era40-visual-qa` (`web/scripts/qa-viewports.mjs`),
   - `era40-creative-refinement`.
3. Do produkčních komponent nesahej bez schválené specifikace v `docs/era40-ai/motion/specs/`.
4. Po dokončení zapiš poučení do znalostní báze (`decision-log.md`, `motion/*`, `technical/*`) a oprav skill, pokud se chyba opakovala.


## Fáze 11 — platný postup od 14. 11. 2026

Při počátečním studiu, auditu a nastavování neměň produkční komponenty ani runtime závislosti. Vstupní bod: `docs/era40-ai/README.md`; ověřovací dodatek Codexu: `docs/era40-ai/SETUP-VERIFICATION.md`. Projektové skilly jsou sdílené: Claude je načítá z `.claude/skills`, Codex z `.agents/skills` (odkazy na stejné soubory).

Nová významná animace jde přes skutečně prohlédnutou referenci → technický rozbor → původní ERA40 choreografii → izolovaný prototyp → vizuální revizi → výslovné schválení konkrétní specifikace → úpravu existujícího webu → prohlížečové QA → poučení. Schválení prototypu není schválení produkční integrace. Instalovaný skill ani přečtený tutoriál nejsou důkazem zvládnutého a ověřeného 3D efektu.

Číslo 40 a „navždy“ smějí podporovat příběh. Dosavadní odmítnutí dekorativního ∞ není zákaz nového smysluplného konceptu navždy; významná změna motivu ale vyžaduje nový schválený návrh. Odkaz na koordinaci: `web/docs/CLAUDE-COORDINATION.md` (alias `Codex-COORDINATION.md`).

## Orchestrace Claude × Codex (od 15. 11. 2026)

Claude je kreativní ředitel a orchestrátor, Codex hlavní implementační inženýr. Systém práce je v `docs/orchestration/ORCHESTRATION.md`:
- briefy patří do `docs/agent-briefs/`,
- Codex se spouští přes `tools/codex-task.sh` (`codex exec`, nikdy bez sandboxu),
- reporty jsou v `docs/agent-reports/`, review v `docs/qa/`.

Úkol je hotový teprve po Claudově review s verdiktem PŘIJATO. Jednotná QA matice je v §7, pravidla souběhu a worktree v §8. Audit a chybějící podklady: `docs/orchestration/PROJECT_AUDIT.md` a `MISSING_INPUTS.md`. Ve fázi 1 (kreativní směry) zastavit a nechat Jakuba vybrat.
