# Rytm światła

Integracja Home Assistant (HACS), która prowadzi jasność i barwę światła według rytmu słońca,
a gdy ktoś przejmie światło (pilot, aplikacja, dashboard, automatyzacja), zostawia je w spokoju
do zgaszenia albo do naciśnięcia „Wznów”.

Wymaga Home Assistant 2025.12 lub nowszego.

## Instalacja (HACS)

1. HACS → ⋮ → **Niestandardowe repozytoria** → adres tego repo, kategoria **Integracja**.
2. Zainstaluj „Rytm światła” i zrestartuj Home Assistant.
3. Ustawienia → Urządzenia i usługi → **Dodaj integrację** → „Rytm światła”.
4. W integracji kliknij **Dodaj grupę świateł**: nazwa, światła, interwał, przejście.
   Listę świateł zmienisz później przez ⋮ przy grupie → **Zmień konfigurację**.

## Tryby

| Tryb | Działanie |
|---|---|
| Wyłączony | Rytm nic nie robi. Przełącznik „Rytm” wraca do ostatniego aktywnego trybu. |
| Ręczny | Suwaki jasności i barwy. Świecące światła zmieniają się od razu, zgaszone dostają wartości przy włączeniu. |
| Słońce (dom) | Krzywa wg wschodu i zachodu słońca w lokalizacji Home Assistant. |
| Słońce (inna strefa) | Krzywa wg wschodu i zachodu w wybranej strefie (`zone.*`) albo we własnych współrzędnych. Liczony jest **faktyczny moment**: zachód tam o 21:00 czasu polskiego oznacza zachód o 21:00 u Ciebie. |

**Sen** działa w każdym aktywnym trybie i ustawia przygaszone wartości na noc (domyślnie 3 % i 2000 K).
W trybie Wyłączony nie robi nic. Zobacz [Godziny snu](#godziny-snu).

**Kształt krzywej**: liniowy albo łagodny (wolny start i koniec przejścia).

**Co sterować**: jasność i barwa, tylko jasność albo tylko barwa. Rytm nie rusza tego, czym nie steruje,
i nie traktuje zmian w tym zakresie jako przejęcia.

## Godziny snu

Po włączeniu **Godzin snu** Sen włącza się i wyłącza sam:

- **początek i koniec snu** (domyślnie 22:30–06:30, noc może przechodzić przez północ),
- **przejście** (domyślnie 30 min): światła dochodzą do wartości snu przed jego początkiem,
  a po końcu wracają do zwykłego rytmu. 0 = zmiana od razu, przy najbliższej aktualizacji.

Przełącznik **Sen** działa obok harmonogramu:

- włączony wcześniej wieczorem trwa do najbliższego końca snu,
- wyłączony w godzinach snu pomija tylko tę noc; ponowne włączenie cofa pominięcie,
- bez harmonogramu działa jak dotąd: od włączenia do wyłączenia.

Wykresy pokazują godziny snu i światło w ciągu doby razem ze snem. Przy planie **Zmiana strefy** godziny snu
przesuwają się tak jak limity dnia (opcja „Przesuwaj limity dnia razem z planem”).
Rytm steruje tylko świecącymi światłami, więc Sen niczego nie zapala.

Każde światło może mieć **własne wartości snu**. Zastępują one wspólne wartości, a korekta światła
ich nie zmienia.

## Krzywa słońca

- efektywny wschód = min(wschód + offset, najpóźniejszy wschód)
- efektywny zachód = max(zachód + offset, najwcześniejszy zachód)
- narastanie i opadanie są **wyśrodkowane** na efektywnym wschodzie/zachodzie (połowa przed, połowa po),
- noc = wartości minimalne, dzień = maksymalne, barwa zmienia się równomiernie w miredach.

Domyślnie: 25–100 %, 2200–4500 K, offset 0 / −30 min, limity 08:00 / 18:30,
narastanie 60 min, opadanie 90 min, interwał 90 s, przejście 30 s.

## Przejęcie światła

Rytm steruje tylko świecącymi światłami. Światło zostaje **wstrzymane**, gdy:

- ktoś wywoła `light.turn_on` z jasnością, barwą, kolorem lub efektem (dashboard, automatyzacja, budzik, `brightness_step` z pilota w HA),
- stan światła odbiegnie od wartości Rytmu (pilot IKEA powiązany bezpośrednio, aplikacja IKEA/Matter).

Wstrzymanie znika po zgaszeniu światła albo po „Wznów”. Zwykłe włączenie bez parametrów
nie jest przejęciem: Rytm od razu ustawia swoje wartości. „Zastosuj” nigdy nie zapala zgaszonych świateł.

### Powrót światła z offline

Gdy światło było niedostępne (np. bez prądu) i wraca jako **włączone**, Rytm od razu ustawia mu jasność i barwę
na daną chwilę, z korektą, planem zmiany strefy i Snem. Jeśli po kilku sekundach światło nie potwierdzi wartości,
Rytm ponawia komendę jeden raz. Światła, które wraca jako zgaszone, Rytm nie zapala.

- Powrót z offline i restart Home Assistanta zdejmują wstrzymanie.
- Przez 15 s po powrocie komunikaty światła nie są traktowane jako ręczna zmiana
  (Światła i korekty → Zaawansowane → „Margines po powrocie z offline”). Ustawienie jasności lub barwy z HA
  nadal wstrzymuje światło od razu.
- Każdy taki powrót widać w Dzienniku Home Assistanta przy danym świetle.

**ZHA** oznacza żarówkę jako niedostępną domyślnie dopiero po 2 godzinach bez kontaktu. Krótszego zaniku prądu
Rytm może więc nie zauważyć. Czas skrócisz w opcjach integracji ZHA („Consider mains-powered devices unavailable
after”).

Znane ograniczenie IKEA: przy włączeniu żarówka na moment zapala się z poprzednią jasnością,
a potem przechodzi na wartości Rytmu.

## Korekty świateł

Każde światło w grupie może mieć własną korektę względem celu Rytmu, bez tworzenia osobnej grupy:

- **mnożnik jasności** 30–150 % (100 % = bez zmian, 70 % = o 30 % ciemniej), wynik przycinany do 1–100 %,
- **przesunięcie barwy** −1000…+1000 K, przycinane do zakresu żarówki.

Korekty działają we wszystkich trybach, także w trybie Sen, jeśli światło nie ma własnych wartości snu. Wykrywanie przejęcia porównuje stan
z wartością po korekcie. Lepiej przyciemniać jaśniejsze światła niż rozjaśniać słabsze, bo przy 100 %
grupy mnożnik powyżej 100 % nic już nie zmieni.

```yaml
action: rytm.set_correction
data:
  entity_id: light.kinkiet
  brightness: 70
  color_temp_kelvin_offset: -300
```

Ustawienie 100 % i 0 K usuwa korektę. Encja Rytmu jako cel (np. `select.salon_tryb`) ustawia korektę
wszystkim światłom grupy. Korekty ustawisz też suwakami w panelu sterowania.

## Encje (na grupę)

Przełącznik Rytm, tryb, ręczna jasność i barwa, jasność i barwa min/max, offsety, limity godzin,
czasy narastania i opadania, Sen, godziny snu z początkiem, końcem i przejściem, aktualna jasność i barwa (z atrybutami min, max, pozycja),
faza dnia (atrybuty `curve` z krzywą słońca i `plan` z dobą razem ze snem), efektywny wschód i zachód, wstrzymane światła,
przyciski Zastosuj i Wznów.

## Usługi

| Usługa | Opis |
|---|---|
| `rytm.apply` | Zastosuj teraz (encja Rytmu = cała grupa, albo wybrane światła). |
| `rytm.set_manual` | Wartości trybu Ręczny, opcjonalnie z przełączeniem na Ręczny. |
| `rytm.set_correction` | Korekta jasności (mnożnik %) i barwy (±K) wybranych świateł. |
| `rytm.pause` | Wstrzymaj grupę lub wybrane światła. |
| `rytm.resume` | Wznów grupę lub wybrane światła. |

## Panel sterowania

Po instalacji w pasku bocznym pojawia się **Rytm światła**: pełny panel do sterowania grupami, bez wpisywania liczb.

Każda sekcja ma nagłówek, którym ją zwijasz. Ustawienia są ułożone w trzech poziomach:
na wierzchu to, czego używasz na co dzień; pod **Więcej ustawień** szczegóły; pod **Zaawansowane**
dostrajanie integracji (interwał i przejścia, tolerancje wykrywania przejęcia, skład i nazwa grupy,
bezpieczniki i powiadomienia planu podróży). Stan zwinięcia panel zapamiętuje.

- **Nagłówek**: zakładki grup, przełączniki Rytm i Sen, tryb jako przyciski.
- **Krzywa doby** (tryby Słońce). Uchwyty przeciągasz myszą albo palcem:
  - kółka na osi czasu zmieniają czas narastania i opadania,
  - uchwyty „↔” u góry przesuwają wschód i zachód (offset),
  - trójkąty pod osią to limity: najpóźniejszy wschód i najwcześniejszy zachód,
  - prostokąty na krzywej to jasność max i min,
  - podczas przeciągania widać dokładną wartość, a zmiana zapisuje się po puszczeniu.
- **Pasek barwy**: przeciągasz końce zakresu min i max. Obok przełączniki kształtu krzywej i „co sterować”. Pod spodem są „Dokładne wartości” do wpisania liczbami.
- **Lokalizacja** (tryb Słońce – strefa):
  - lokalizacją jest punkt pod celownikiem obracanego globusa; globus przybliżasz kółkiem myszy albo dwoma palcami,
  - współrzędne możesz też wpisać w polu „Lokalizacja pod celownikiem” (np. `54.35, 18.65` albo `54.35N 18.65E`), a globus sam obróci się w to miejsce,
  - przyciski pod globusem to Twoje strefy z HA,
  - tabela pokazuje naturalny i efektywny wschód i zachód w czasie lokalnym tamtego miejsca i w czasie polskim; strefę czasową miejsca wyznacza biblioteka `tzfpy`, doinstalowywana automatycznie (gdy dla danego sprzętu jej brak, czas lokalny jest przybliżany z długości geograficznej),
  - zmiana zapisuje się dopiero przyciskiem „Zapisz lokalizację”.
- **Tryb Ręczny**: kwadrat, w którym poziomo jest barwa, a pionowo jasność. Przeciągasz punkt, a kropki pokazują światła.
- **Sen**: suwaki jasności i barwy z podglądem koloru, godziny snu i przejście.
- **Światła i korekty**: dla każdego światła suwaki korekty jasności (×) i barwy (±K), własne wartości snu, status oraz przyciski Wstrzymaj, Wznów i ↺ (bez korekty).
- **Zaawansowane** (tylko administrator): interwał, przejście, osobne komendy. Zapis przeładowuje integrację.

Mapa świata jest wbudowana w integrację, więc globus działa bez dostępu do internetu.

## Zmiana strefy (przestawianie przed podróżą)

Sekcja **Zmiana strefy** w panelu prowadzi jeden plan podróży dla całej integracji, dla wybranych grup.
Plan przesuwa rytm świateł dzień po dniu w stronę czasu w miejscu docelowym. Działa w trybach Słońce.

- **Cel**: globus z celownikiem, wpisane współrzędne albo strefa z HA. Strefa czasowa i różnica czasu
  liczą się same na dzień wyjazdu, z czasem letnim w obu miejscach.
- **Terminy**: wyjazd (data i godzina), początek przestawiania, opcjonalnie powrót i liczba dni readaptacji.
  Znaczniki „start”, „wyjazd” i „powrót” możesz też przeciągać na osi planu.
- **Część zmiany przed wyjazdem**: domyślnie połowa. Resztę robisz po przylocie.
- **Profil**: stały krok, łagodnie, przyspieszająco albo wg kierunku (wcześniej do 1 h na dobę, później do 1,5 h;
  typowe zalecenie, nie porada medyczna). **Maks. krok na dobę** obcina część przed wyjazdem, jeśli nie zdążysz;
  panel pokazuje to wprost.
- **Tryb przesuwania**: przesuń krzywą domu (wschód i zachód o tę samą różnicę czasu) albo słońce w miejscu
  docelowym: wschód i zachód przesuwają się **niezależnie**, każdy o swoją różnicę względem słońca w domu
  (np. Fortaleza w grudniu: wschód +1 h 44 min, zachód +6 h 12 min), stopniowo według planu.
- **Limity dnia** (najpóźniejszy wschód, najwcześniejszy zachód) domyślnie przesuwają się razem z planem;
  w Zaawansowanych możesz zostawić je w czasie domowym. Tabela oznacza gwiazdką godziny wyznaczone przez limit,
  a nie przez słońce, i pokazuje słońce w domu dla porównania.
- **Kierunek**: najkrótsza droga, zawsze wcześniej albo zawsze później.
- **Bezpieczniki**: najwcześniejsze rozjaśnianie i najpóźniejsze ściemnianie w czasie domowym.
- **Podczas pobytu**: zwykły rytm, utrzymanie czasu docelowego albo wyłączenie Rytmu.
- **Codzienne powiadomienie** o wybranej godzinie przez usługę `notify.*`, np.
  „Zmiana strefy (Enoshima): przygotowanie, dzień 3 z 4. Przesunięcie świateł: −1 h 41 min. Rozjaśnianie 05:41–06:41, ściemnianie 15:48–17:18.”
- Przesunięcie narasta płynnie przez całą dobę, bez skoku o północy.
- **Tabela dni** pokazuje godziny rozjaśniania i ściemniania w czasie polskim i w czasie lokalnym celu.
- Wykres planu pojawia się jako podgląd, gdy tylko wybierzesz miejsce na globusie. Zapisuje się po „Ustaw jako cel”.

Encje urządzenia „Zmiana strefy”: przełącznik planu, sensor przesunięcia dziś (minuty, np. do przesuwania budzika),
sensor etapu planu, przyciski „Zwykły rytm dziś” i „Zakończ plan”.

## Pulpit z kartami

Gotowy widok Sekcje: [`dashboards/rytm_panel.yaml`](dashboards/rytm_panel.yaml).

### Karta grupy (paski i doba)

```yaml
type: custom:rytm-card
entity: sensor.salon_faza_dnia
show_chart: true      # opcjonalnie
chart_height: 150     # opcjonalnie
```

- Paski jasności i barwy pokazują zakres min–max, cel Rytmu (duże kółko) i każde świecące światło (kropki, puste dla wstrzymanych). Pasek barwy ma gradient od ciepłej do zimnej.
- Wykres doby to krzywa jasności wypełniona kolorem barwy, z pasmami narastania i opadania oraz linią „teraz”.
- Plakietka trybu otwiera wybór trybu. „Wstrzymane: N · Wznów” zdejmuje wstrzymania jednym kliknięciem.

### Wykres 3D doby

Karta jest dostarczana razem z integracją, więc nie trzeba jej instalować osobno ani dodawać zasobu.
Po aktualizacji i restarcie HA odśwież przeglądarkę (Ctrl+F5), a potem
**Dodaj kartę → „Rytm – wykres 3D”** albo w YAML:

```yaml
type: custom:rytm-3d-card
entity: sensor.salon_faza_dnia   # sensor „Faza dnia” grupy
height: 340                      # opcjonalnie
title: Salon                     # opcjonalnie
```

- Oś pozioma to czas, pionowa to jasność, a w głąb jest barwa.
- Kolorowa linia to krzywa doby. Szare linie na podłodze i tylnej ścianie to jej rzuty.
- Pomarańczowe płaszczyzny to początek i koniec narastania, fioletowe to opadania. ☀ oznacza efektywny wschód i zachód.
- Pusty okrąg to cel Rytmu w tej chwili, a kropki to świecące światła. Puste kropki to światła wstrzymane, kwadraty to światła bez regulacji barwy. „×2” oznacza dwa światła o tych samych wartościach.
- W trybie Ręczny krzywa jest wyblakła, a wartości ręczne pokazuje przerywana linia.
- Karta służy tylko do podglądu. Przeciągnięcie obraca widok, a dwuklik go resetuje.

## Blueprint budzika

[`blueprints/automation/rytm/wlaczanie-swiatel-z-przejsciem.yaml`](blueprints/automation/rytm/wlaczanie-swiatel-z-przejsciem.yaml):
płynne włączanie świateł o stałej godzinie, jednorazowo o godzinie budzika lub po innych wyzwalaczach.

Import: Ustawienia → Automatyzacje i sceny → Blueprinty → **Importuj blueprint** i wklej adres:

```
https://github.com/marurbanowicz-droid/ha-rytm-swiatla/blob/main/blueprints/automation/rytm/wlaczanie-swiatel-z-przejsciem.yaml
```

Opcja **Wstrzymaj Rytm na czas budzika** (sekcja „Rytm światła”) wywołuje `rytm.pause` tuż przed włączeniem świateł.
Po zakończeniu budzika światła zostają bez zmian, a Rytm przejmie je dopiero po zgaszeniu i ponownym włączeniu.
Bez zainstalowanej integracji opcja nic nie robi.

## Licencja

MIT
