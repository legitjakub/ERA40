# Spec 042 · Stránky příběhů, které se dají hrát

**Stav:** HOTOVO 29. 12. 2026. Na `main` 30. 12. 2026.

## Zadání (Jakub, 29. 12. 2026)

„Vyměnit ty příběhové videa a promysli ty příběhové podstránky ještě, ať to je taky pěkné, inspiruj se zbytkem webu a vším, prostě interaktivní, zábavné, poutavé.“

## Myšlenka

V každém příběhu je jeden okamžik, který si jde zkusit rukou. Tereza musela mluvit nahlas, Jakub se držel nákresu, Martin čekal na úřadě. Scéna je u všech stejná: obří věta, hračka, jedna věta pod ní. Hračka je pokaždé jiná.

| Příběh | Věta | Co se dělá |
|---|---|---|
| valencie | Řekni to **nahlas** | podržením roste věta, dokud nezazní celá |
| lipsko | Přelož si **poradu** | šest německých slov z porady, dotyk je přeloží |
| praha-in | Pověs její **adresu** | cedule se houpe na šroubu, chytí se rovná |
| porto-sos | Drž se **nákresu** | nožem na soustruhu až na obrys |
| ucitelka | Vezmi je **ven** | patnáct židlí se odhodí, za nimi je louka |
| vymena | Natoč **šest záběrů** | dotyk vezme záběr, ze šesti je film |
| kariera | Vydrž **v čekárně** | osm vteřin se ničeho nedotknout |
| pratelstvi | Udrž ten **rozhovor** | slovo se přehazuje mezi dvěma stranami |

**Pravidla:** jeden úkol na příběh, vysvětlený jednou větou. „Ukaž mi to“ dokončí každou hračku samo, i z klávesnice. „Ještě jednou“ ji vrátí na začátek. Nic se neukládá. Při omezeném pohybu se nic netřese a nelétá. Rozměry hračky se počítají z výšky jejího jeviště (`cqh`), takže se vejde i na telefon naležato.

**Pořadí stránky:** film → citát → fotka s textem → hračka → cesta na mapě → co pokračuje dál → další příběh.

## Osm nových filmů

Pexels, ve složce `web/public/media/story-films`. Nová adresa zajistí, že nikdo nedostane starý film z mezipaměti. Zápis v `media.json` a `web/docs/MEDIA-CREDITS.md`. Lidé na záběrech nejsou účastníci programu, popisek „Modelový příběh“ zůstává.

| Příběh | Pexels |
|---|---|
| valencie | 5386812 |
| lipsko | 6913859 |
| praha-in | 34914809 |
| porto-sos | 5895494 |
| ucitelka | 8951279 |
| vymena | 9810700 |
| kariera | 7687927 |
| pratelstvi | 35663138 |

Fotka u učitelky je teď snímek z jejího filmu (`ph-class-outside.jpg`). Dřívější dílna s keramikou k příběhu o učení venku neseděla.

## Kód

`web/src/components/play/` (`StoryPlay` a osm hraček), texty v `web/src/content/story-play.ts`. Testy v `web/scripts/qa-site.mjs`: každá hračka rukou, prstem, z klávesnice, naležato a při omezeném pohybu.
