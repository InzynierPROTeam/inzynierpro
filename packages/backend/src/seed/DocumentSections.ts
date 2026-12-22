import {
  defaultDocumentSectionMarker,
  DocumentSectionAddress,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  type DocumentSectionStatus,
  inForceSection,
  repealedSection,
} from '@inzpro/domain/modules/learning-content/document-section-status'
import type { AnyRichContentNode } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'

import { bold, italic, p, sup, tableOf, td, th } from './rich-text.js'

export type SeedSection = {
  readonly address: string
  readonly parentAddress: string | null
  readonly title: string | null
  readonly marker: string | null
  readonly status: DocumentSectionStatus
  readonly content: ReadonlyArray<AnyRichContentNode> | null
}

type SectionOptions = {
  readonly title?: string
  readonly marker?: string
  readonly status?: DocumentSectionStatus
}

const section = (
  address: string,
  parentAddress: string | null,
  content: ReadonlyArray<AnyRichContentNode> | null,
  { title, marker, status = inForceSection }: SectionOptions = {},
): SeedSection => ({
  address,
  parentAddress,
  title: title ?? null,
  marker:
    marker ?? Option.getOrNull(defaultDocumentSectionMarker(DocumentSectionAddress.make(address))),
  status,
  content,
})

// EXTERNAL: Prawo budowlane, Dz.U. 2024 poz. 725 (t.j.), https://eli.gov.pl/api/acts/DU/2024/725/text.html; the full text of each article the published seeded questions use, with spaced hyphens replaced by en dashes.
export const buildingLawSections: ReadonlyArray<SeedSection> = [
  section('rozdz:3', null, null, { title: 'Prawa i obowiązki uczestników procesu budowlanego' }),
  section('art:17', 'rozdz:3', [p('Uczestnikami procesu budowlanego, w rozumieniu ustawy, są:')]),
  section('art:17/pkt:1', 'art:17', [p('inwestor;')]),
  section('art:17/pkt:2', 'art:17', [p('inspektor nadzoru inwestorskiego;')]),
  section('art:17/pkt:3', 'art:17', [p('projektant;')]),
  section('art:17/pkt:4', 'art:17', [p('kierownik budowy lub kierownik robót.')]),
  section('art:18', 'rozdz:3', null),
  section('art:18/ust:1', 'art:18', [
    p(
      'Do obowiązków inwestora należy zorganizowanie procesu budowy, z uwzględnieniem zawartych w przepisach zasad bezpieczeństwa i ochrony zdrowia, a w szczególności zapewnienie:',
    ),
  ]),
  section('art:18/ust:1/pkt:1', 'art:18/ust:1', [
    p('opracowania projektu budowlanego i, stosownie do potrzeb, innych projektów,'),
  ]),
  section('art:18/ust:1/pkt:2', 'art:18/ust:1', [
    p('objęcia kierownictwa budowy przez kierownika budowy,'),
  ]),
  section('art:18/ust:1/pkt:3', 'art:18/ust:1', [
    p('opracowania planu bezpieczeństwa i ochrony zdrowia,'),
  ]),
  section('art:18/ust:1/pkt:4', 'art:18/ust:1', [p('wykonania i odbioru robót budowlanych,')]),
  section('art:18/ust:1/pkt:5', 'art:18/ust:1', [
    p(
      'w przypadkach uzasadnionych wysokim stopniem skomplikowania robót budowlanych lub warunkami gruntowymi, nadzoru nad wykonywaniem robót budowlanych',
    ),
  ]),
  section('art:18/ust:1/txt:1', 'art:18/ust:1', [
    p('– przez osoby o odpowiednich kwalifikacjach zawodowych.'),
  ]),
  section('art:18/ust:2', 'art:18', [
    p('Inwestor może ustanowić inspektora nadzoru inwestorskiego na budowie.'),
  ]),
  section('art:18/ust:3', 'art:18', [
    p('Inwestor może zobowiązać projektanta do sprawowania nadzoru autorskiego.'),
  ]),
  section('art:20', 'rozdz:3', null),
  section('art:20/ust:1', 'art:20', [p('Do podstawowych obowiązków projektanta należy:')]),
  section('art:20/ust:1/pkt:1', 'art:20/ust:1', [
    p(
      'opracowanie projektu budowlanego w sposób zgodny z wymaganiami ustawy, ustaleniami określonymi w decyzjach administracyjnych dotyczących zamierzenia budowlanego, obowiązującymi przepisami oraz zasadami wiedzy technicznej;',
    ),
  ]),
  section('art:20/ust:1/pkt:1a', 'art:20/ust:1', [
    p(
      'zapewnienie, w razie potrzeby, udziału w opracowaniu projektu budowlanego osób posiadających uprawnienia budowlane do projektowania w odpowiedniej specjalności;',
    ),
  ]),
  section('art:20/ust:1/pkt:1aa', 'art:20/ust:1', [
    p(
      'wzajemne skoordynowanie techniczne wykonanych przez osoby, o których mowa w pkt 1a, opracowań projektowych, zapewniające uwzględnienie zawartych w przepisach zasad bezpieczeństwa i ochrony zdrowia w procesie budowy, z uwzględnieniem specyfiki projektu budowlanego, oraz zapewnienie zgodności projektu technicznego z projektem zagospodarowania działki lub terenu oraz projektem architektoniczno-budowlanym;',
    ),
  ]),
  section('art:20/ust:1/pkt:1b', 'art:20/ust:1', [
    p(
      'sporządzenie informacji dotyczącej bezpieczeństwa i ochrony zdrowia ze względu na specyfikę projektowanego obiektu budowlanego, uwzględnianej w planie bezpieczeństwa i ochrony zdrowia;',
    ),
  ]),
  section('art:20/ust:1/pkt:1c', 'art:20/ust:1', [p('określenie obszaru oddziaływania obiektu;')]),
  section('art:20/ust:1/pkt:2', 'art:20/ust:1', [
    p(
      'uzyskanie wymaganych opinii, uzgodnień i sprawdzeń rozwiązań projektowych w zakresie wynikającym z przepisów;',
    ),
  ]),
  section('art:20/ust:1/pkt:3', 'art:20/ust:1', [
    p('wyjaśnianie wątpliwości dotyczących projektu i zawartych w nim rozwiązań;'),
  ]),
  section('art:20/ust:1/pkt:3a', 'art:20/ust:1', [
    p(
      'sporządzanie lub uzgadnianie indywidualnej dokumentacji technicznej, o której mowa w art. 10 ust. 1 ustawy z dnia 16 kwietnia 2004 r. o wyrobach budowlanych (Dz. U. z 2021 r. poz. 1213);',
    ),
  ]),
  section('art:20/ust:1/pkt:4', 'art:20/ust:1', [
    p(
      'sprawowanie nadzoru autorskiego na żądanie inwestora lub organu administracji architektoniczno-budowlanej w zakresie:',
    ),
  ]),
  section('art:20/ust:1/pkt:4/lit:a', 'art:20/ust:1/pkt:4', [
    p('stwierdzania w toku wykonywania robót budowlanych zgodności realizacji z projektem,'),
  ]),
  section('art:20/ust:1/pkt:4/lit:b', 'art:20/ust:1/pkt:4', [
    p(
      'uzgadniania możliwości wprowadzenia rozwiązań zamiennych w stosunku do przewidzianych w projekcie, zgłoszonych przez kierownika budowy lub inspektora nadzoru inwestorskiego.',
    ),
  ]),
  section('art:20/ust:2', 'art:20', [
    p(
      'Projektant zapewnia sprawdzenie projektu architektoniczno-budowlanego oraz technicznego pod względem zgodności z przepisami, w tym techniczno-budowlanymi, przez osobę posiadającą uprawnienia budowlane do projektowania bez ograniczeń w odpowiedniej specjalności.',
    ),
  ]),
  section('art:20/ust:3', 'art:20', [p('Obowiązek, o którym mowa w ust. 2, nie dotyczy:')]),
  section('art:20/ust:3/pkt:1', 'art:20/ust:3', [
    p('zakresu objętego sprawdzaniem i opiniowaniem na podstawie przepisów szczególnych;'),
  ]),
  section('art:20/ust:3/pkt:2', 'art:20/ust:3', [
    p(
      'projektów obiektów budowlanych o prostej konstrukcji, jak: budynki mieszkalne jednorodzinne, niewielkie obiekty gospodarcze, inwentarskie i składowe.',
    ),
  ]),
  section('art:20/ust:4', 'art:20', [p('(uchylony)')], { status: repealedSection }),
  section('art:22', 'rozdz:3', [p('Do podstawowych obowiązków kierownika budowy należy:')]),
  section('art:22/pkt:1', 'art:22', [
    p(
      'protokolarne przejęcie od inwestora i odpowiednie zabezpieczenie terenu budowy wraz ze znajdującymi się na nim obiektami budowlanymi, urządzeniami technicznymi i stałymi punktami osnowy geodezyjnej oraz podlegającymi ochronie elementami środowiska przyrodniczego i kulturowego;',
    ),
  ]),
  section('art:22/pkt:2', 'art:22', [p('prowadzenie dokumentacji budowy;')]),
  section('art:22/pkt:3', 'art:22', [
    p(
      'zapewnienie geodezyjnego wytyczenia obiektu oraz zorganizowanie budowy i kierowanie budową obiektu budowlanego w sposób zgodny z projektem lub pozwoleniem na budowę, przepisami, w tym techniczno-budowlanymi, oraz przepisami bezpieczeństwa i higieny pracy;',
    ),
  ]),
  section('art:22/pkt:3a', 'art:22', [
    p(
      'koordynowanie realizacji zadań zapobiegających zagrożeniom bezpieczeństwa i ochrony zdrowia:',
    ),
  ]),
  section('art:22/pkt:3a/lit:a', 'art:22/pkt:3a', [
    p(
      'przy opracowywaniu technicznych lub organizacyjnych założeń planowanych robót budowlanych lub ich poszczególnych etapów, które mają być prowadzone jednocześnie lub kolejno,',
    ),
  ]),
  section('art:22/pkt:3a/lit:b', 'art:22/pkt:3a', [
    p(
      'przy planowaniu czasu wymaganego do zakończenia robót budowlanych lub ich poszczególnych etapów;',
    ),
  ]),
  section('art:22/pkt:3b', 'art:22', [
    p(
      'koordynowanie działań zapewniających przestrzeganie podczas wykonywania robót budowlanych zasad bezpieczeństwa i ochrony zdrowia zawartych w przepisach, o których mowa w art. 21a ust. 3, oraz w planie bezpieczeństwa i ochrony zdrowia;',
    ),
  ]),
  section('art:22/pkt:3c', 'art:22', [
    p(
      'wprowadzanie niezbędnych zmian w informacji, o której mowa w art. 20 ust. 1 pkt 1b, oraz w planie bezpieczeństwa i ochrony zdrowia, wynikających z postępu wykonywanych robót budowlanych;',
    ),
  ]),
  section('art:22/pkt:3d', 'art:22', [
    p(
      'podejmowanie niezbędnych działań uniemożliwiających wstęp na budowę osobom nieupoważnionym;',
    ),
  ]),
  section('art:22/pkt:3e', 'art:22', [
    p('zapewnienie przy wykonywaniu robót budowlanych stosowania wyrobów, zgodnie z art. 10;'),
  ]),
  section('art:22/pkt:4', 'art:22', [
    p(
      'wstrzymanie robót budowlanych w przypadku stwierdzenia możliwości powstania zagrożenia oraz bezzwłoczne zawiadomienie o tym właściwego organu;',
    ),
  ]),
  section('art:22/pkt:5', 'art:22', [
    p(
      'zawiadomienie inwestora o wpisie do dziennika budowy dotyczącym wstrzymania robót budowlanych z powodu wykonywania ich niezgodnie z projektem;',
    ),
  ]),
  section('art:22/pkt:6', 'art:22', [p('realizacja zaleceń wpisanych do dziennika budowy;')]),
  section('art:22/pkt:7', 'art:22', [
    p(
      'zgłaszanie inwestorowi do sprawdzenia lub odbioru wykonanych robót ulegających zakryciu bądź zanikających oraz zapewnienie dokonania wymaganych przepisami lub ustalonych w umowie prób i sprawdzeń instalacji, urządzeń technicznych i przewodów kominowych przed zgłoszeniem obiektu budowlanego do odbioru;',
    ),
  ]),
  section('art:22/pkt:8', 'art:22', [
    p('przygotowanie dokumentacji powykonawczej obiektu budowlanego;'),
  ]),
  section('art:22/pkt:9', 'art:22', [
    p(
      'zgłoszenie obiektu budowlanego do odbioru odpowiednim wpisem do dziennika budowy oraz uczestniczenie w czynnościach odbioru i zapewnienie usunięcia stwierdzonych wad, a także przekazanie inwestorowi oświadczenia, o którym mowa w art. 57 ust. 1 pkt 2.',
    ),
  ]),
  section('art:24', 'rozdz:3', null),
  section('art:24/ust:1', 'art:24', [
    p(
      'Łączenie funkcji kierownika budowy i inspektora nadzoru inwestorskiego nie jest dopuszczalne.',
    ),
  ]),
  section('art:24/ust:2', 'art:24', [
    p('Przepisy ust. 1 oraz art. 22 i art. 23 stosuje się odpowiednio do kierownika robót.'),
  ]),
  section('rozdz:4', null, null, {
    title: 'Postępowanie poprzedzające rozpoczęcie robót budowlanych',
  }),
  section('art:28', 'rozdz:4', null),
  section('art:28/ust:1', 'art:28', [
    p(
      'Roboty budowlane można rozpocząć jedynie na podstawie decyzji o pozwoleniu na budowę, z zastrzeżeniem art. 29-31.',
    ),
  ]),
  section('art:28/ust:1a', 'art:28', [
    p('Decyzję o pozwoleniu na budowę wydaje organ administracji architektoniczno-budowlanej.'),
  ]),
  section('art:28/ust:2', 'art:28', [
    p(
      'Stronami w postępowaniu w sprawie pozwolenia na budowę są: inwestor oraz właściciele, użytkownicy wieczyści lub zarządcy nieruchomości znajdujących się w obszarze oddziaływania obiektu.',
    ),
  ]),
  section('art:28/ust:3', 'art:28', [
    p(
      'Przepisu art. 31 Kodeksu postępowania administracyjnego nie stosuje się w postępowaniu w sprawie pozwolenia na budowę.',
    ),
  ]),
  section('art:28/ust:3a', 'art:28', [
    p(
      'Do postępowania w sprawie pozwolenia na budowę, poprzedzonego decyzją o środowiskowych uwarunkowaniach, stosuje się przepisy art. 86g i art. 86h ustawy z dnia 3 października 2008 r. o udostępnianiu informacji o środowisku i jego ochronie, udziale społeczeństwa w ochronie środowiska oraz o ocenach oddziaływania na środowisko  (Dz. U. z 2023 r. poz. 1094, z późn. zm.).',
    ),
  ]),
  section('art:28/ust:4', 'art:28', [
    p(
      'Przepisów ust. 2 i 3 nie stosuje się w postępowaniu w sprawie pozwolenia na budowę wymagającym udziału społeczeństwa zgodnie z przepisami ustawy z dnia 3 października 2008 r. o udostępnianiu informacji o środowisku i jego ochronie, udziale społeczeństwa w ochronie środowiska oraz o ocenach oddziaływania na środowisko.',
    ),
  ]),
  section('art:29', 'rozdz:4', null),
  section('art:29/ust:1', 'art:29', [
    p(
      'Nie wymaga decyzji o pozwoleniu na budowę, natomiast wymaga zgłoszenia, o którym mowa w art. 30, budowa:',
    ),
  ]),
  section('art:29/ust:1/pkt:1', 'art:29/ust:1', [
    p(
      'wolno stojących budynków mieszkalnych jednorodzinnych, których obszar oddziaływania mieści się w całości na działce lub działkach, na których zostały zaprojektowane;',
    ),
  ]),
  section('art:29/ust:1/pkt:1a', 'art:29/ust:1', [
    p(
      'wolno stojących, nie więcej niż dwukondygnacyjnych budynków mieszkalnych jednorodzinnych o powierzchni zabudowy do 70 m',
      sup('2'),
      ', których obszar oddziaływania mieści się w całości na działce lub działkach, na których zostały zaprojektowane, a budowa jest prowadzona w celu zaspokojenia własnych potrzeb mieszkaniowych inwestora;',
    ),
  ]),
  section('art:29/ust:1/pkt:2', 'art:29/ust:1', [p('sieci:')]),
  section('art:29/ust:1/pkt:2/lit:a', 'art:29/ust:1/pkt:2', [
    p('elektroenergetycznych obejmujących napięcie znamionowe nie wyższe niż 15 kV,'),
  ]),
  section('art:29/ust:1/pkt:2/lit:b', 'art:29/ust:1/pkt:2', [p('wodociągowych,')]),
  section('art:29/ust:1/pkt:2/lit:c', 'art:29/ust:1/pkt:2', [p('kanalizacyjnych,')]),
  section('art:29/ust:1/pkt:2/lit:d', 'art:29/ust:1/pkt:2', [p('cieplnych,')]),
  section('art:29/ust:1/pkt:2/lit:e', 'art:29/ust:1/pkt:2', [
    p('gazowych o ciśnieniu roboczym nie wyższym niż 0,5 MPa;'),
  ]),
  section('art:29/ust:1/pkt:3', 'art:29/ust:1', [
    p(
      'wolno stojących parterowych budynków stacji transformatorowych i kontenerowych stacji transformatorowych o powierzchni zabudowy do 35 m',
      sup('2'),
      ';',
    ),
  ]),
  section('art:29/ust:1/pkt:4', 'art:29/ust:1', [
    p(
      'obiektów budowlanych, niewymienionych w pkt 2, 3 i 5-30 oraz w ust. 2, usytuowanych na terenach zamkniętych, ustalonych decyzją Ministra Obrony Narodowej lub ministra właściwego do spraw wewnętrznych, z wyłączeniem budynków mieszkalnych, zamieszkania zbiorowego oraz użyteczności publicznej;',
    ),
  ]),
  section('art:29/ust:1/pkt:5', 'art:29/ust:1', [
    p('oczyszczalni ścieków o wydajności do 7,50 m', sup('3'), ' na dobę;'),
  ]),
  section('art:29/ust:1/pkt:6', 'art:29/ust:1', [
    p('zbiorników bezodpływowych na nieczystości ciekłe o pojemności do 10 m', sup('3'), ';'),
  ]),
  section('art:29/ust:1/pkt:7', 'art:29/ust:1', [
    p(
      'tymczasowych obiektów budowlanych niepołączonych trwale z gruntem i przewidzianych do rozbiórki lub przeniesienia w inne miejsce – w terminie określonym w zgłoszeniu, ale nie później niż przed upływem 180 dni od dnia rozpoczęcia budowy określonego w zgłoszeniu;',
    ),
  ]),
  section('art:29/ust:1/pkt:8', 'art:29/ust:1', [
    p(
      'pomostów o długości całkowitej do 25 m i wysokości, liczonej od korony pomostu do dna akwenu, do 2,50 m;',
    ),
  ]),
  section('art:29/ust:1/pkt:9', 'art:29/ust:1', [
    p(
      'instalacji zbiornikowych na gaz płynny z pojedynczym zbiornikiem o pojemności do 7 m',
      sup('3'),
      ', przeznaczonych do zasilania instalacji gazowych w budynkach mieszkalnych jednorodzinnych;',
    ),
  ]),
  section('art:29/ust:1/pkt:10', 'art:29/ust:1', [p('kanalizacji kablowej;')]),
  section('art:29/ust:1/pkt:11', 'art:29/ust:1', [
    p('zjazdów z dróg krajowych i wojewódzkich oraz zatok parkingowych na tych drogach;'),
  ]),
  section('art:29/ust:1/pkt:12', 'art:29/ust:1', [
    p(
      'obiektów budowlanych służących bezpośrednio do wykonywania działalności regulowanej ustawą z dnia 9 czerwca 2011 r. – Prawo geologiczne i górnicze  (Dz. U. z 2023 r. poz. 633, 1688 i 2029) w zakresie poszukiwania i rozpoznawania złóż węglowodorów;',
    ),
  ]),
  section('art:29/ust:1/pkt:13', 'art:29/ust:1', [
    p(
      'obiektów budowlanych piętrzących wodę i upustowych o wysokości piętrzenia poniżej 1 m poza śródlądowymi drogami wodnymi oraz poza obszarem parków narodowych, rezerwatów przyrody i parków krajobrazowych oraz ich otulin;',
    ),
  ]),
  section('art:29/ust:1/pkt:14', 'art:29/ust:1', [p('wolno stojących:')]),
  section('art:29/ust:1/pkt:14/lit:a', 'art:29/ust:1/pkt:14', [
    p('parterowych budynków gospodarczych,'),
  ]),
  section('art:29/ust:1/pkt:14/lit:b', 'art:29/ust:1/pkt:14', [p('garaży,')]),
  section('art:29/ust:1/pkt:14/lit:c', 'art:29/ust:1/pkt:14', [p('wiat')]),
  section('art:29/ust:1/pkt:14/txt:1', 'art:29/ust:1/pkt:14', [
    p(
      '– o powierzchni zabudowy do 35 m',
      sup('2'),
      ', przy czym łączna liczba tych obiektów na działce nie może przekraczać dwóch na każde 500 m',
      sup('2'),
      ' powierzchni działki;',
    ),
  ]),
  section('art:29/ust:1/pkt:15', 'art:29/ust:1', [p('przydomowych:')]),
  section('art:29/ust:1/pkt:15/lit:a', 'art:29/ust:1/pkt:15', [p('ganków,')]),
  section('art:29/ust:1/pkt:15/lit:b', 'art:29/ust:1/pkt:15', [p('oranżerii (ogrodów zimowych)')]),
  section('art:29/ust:1/pkt:15/txt:1', 'art:29/ust:1/pkt:15', [
    p(
      '– o powierzchni zabudowy do 35 m',
      sup('2'),
      ', przy czym łączna liczba tych obiektów na działce nie może przekraczać dwóch na każde 500 m',
      sup('2'),
      ' powierzchni działki;',
    ),
  ]),
  section('art:29/ust:1/pkt:16', 'art:29/ust:1', [
    p(
      'wolno stojących parterowych budynków rekreacji indywidualnej rozumianych jako budynki przeznaczone do okresowego wypoczynku, o powierzchni zabudowy:',
    ),
  ]),
  section('art:29/ust:1/pkt:16/lit:a', 'art:29/ust:1/pkt:16', [p('do 35 m', sup('2'), ',')]),
  section('art:29/ust:1/pkt:16/lit:b', 'art:29/ust:1/pkt:16', [
    p(
      'powyżej 35 m',
      sup('2'),
      ', ale nie więcej niż 70 m',
      sup('2'),
      ', przy rozpiętości elementów konstrukcyjnych do 6 m i wysięgu wsporników do 2 m',
    ),
  ]),
  section('art:29/ust:1/pkt:16/txt:1', 'art:29/ust:1/pkt:16', [
    p(
      '– przy czym liczba tych budynków na działce nie może być większa niż jeden na każde 500 m',
      sup('2'),
      ' powierzchni działki;',
    ),
  ]),
  section('art:29/ust:1/pkt:17', 'art:29/ust:1', [
    p(
      'parterowych budynków o powierzchni zabudowy do 35 m',
      sup('2'),
      ', służących jako zaplecze do bieżącego utrzymania linii kolejowych, położonych na terenach stanowiących własność Skarbu Państwa, sytuowanych na obszarze Natura 2000;',
    ),
  ]),
  section('art:29/ust:1/pkt:18', 'art:29/ust:1', [
    p(
      'gospodarczych obiektów budowlanych o powierzchni zabudowy do 35 m',
      sup('2'),
      ', przy rozpiętości konstrukcji nie większej niż 4,80 m, oraz stawów i zbiorników wodnych o powierzchni nieprzekraczającej 500 m',
      sup('2'),
      ' i głębokości nieprzekraczającej 2 m od naturalnej powierzchni terenu, przeznaczonych wyłącznie na cele gospodarki leśnej i położonych na gruntach leśnych Skarbu Państwa, sytuowanych na obszarze Natura 2000;',
    ),
  ]),
  section('art:29/ust:1/pkt:19', 'art:29/ust:1', [
    p(
      'stanowisk postojowych dla samochodów osobowych do 10 stanowisk włącznie, sytuowanych na obszarze Natura 2000;',
    ),
  ]),
  section('art:29/ust:1/pkt:20', 'art:29/ust:1', [
    p('boisk szkolnych oraz boisk, kortów tenisowych, bieżni służących do rekreacji;'),
  ]),
  section('art:29/ust:1/pkt:21', 'art:29/ust:1', [p('ogrodzeń o wysokości powyżej 2,20 m;')]),
  section('art:29/ust:1/pkt:22', 'art:29/ust:1', [
    p('przydomowych tarasów naziemnych o powierzchni zabudowy powyżej 35 m', sup('2'), ';'),
  ]),
  section('art:29/ust:1/pkt:23', 'art:29/ust:1', [p('przyłączy:')]),
  section('art:29/ust:1/pkt:23/lit:a', 'art:29/ust:1/pkt:23', [p('elektroenergetycznych,')]),
  section('art:29/ust:1/pkt:23/lit:b', 'art:29/ust:1/pkt:23', [p('wodociągowych,')]),
  section('art:29/ust:1/pkt:23/lit:c', 'art:29/ust:1/pkt:23', [p('kanalizacyjnych,')]),
  section('art:29/ust:1/pkt:23/lit:d', 'art:29/ust:1/pkt:23', [p('gazowych,')]),
  section('art:29/ust:1/pkt:23/lit:e', 'art:29/ust:1/pkt:23', [p('cieplnych,')]),
  section('art:29/ust:1/pkt:23/lit:f', 'art:29/ust:1/pkt:23', [p('telekomunikacyjnych')]),
  section('art:29/ust:1/pkt:23/txt:1', 'art:29/ust:1/pkt:23', [p('– z zastrzeżeniem art. 29a;')]),
  section('art:29/ust:1/pkt:24', 'art:29/ust:1', [
    p(
      'kanałów technologicznych, w rozumieniu art. 4 pkt 15a ustawy z dnia 21 marca 1985 r. o drogach publicznych  (Dz. U. z 2024 r. poz. 320), w pasie drogowym w ramach przebudowy drogi;',
    ),
  ]),
  section('art:29/ust:1/pkt:25', 'art:29/ust:1', [
    p(
      'stacji ładowania, w rozumieniu art. 2 pkt 27 ustawy z dnia 11 stycznia 2018 r. o elektromobilności i paliwach alternatywnych  (Dz. U. z 2023 r. poz. 875, 1394, 1506 i 1681), z wyłączeniem infrastruktury ładowania drogowego transportu publicznego w rozumieniu art. 2 pkt 3 tej ustawy;',
    ),
  ]),
  section('art:29/ust:1/pkt:26', 'art:29/ust:1', [
    p('niecek dezynfekcyjnych, w tym niecek dezynfekcyjnych z zadaszeniem;'),
  ]),
  section('art:29/ust:1/pkt:27', 'art:29/ust:1', [
    p(
      'podbudowy słupowej dla telekomunikacyjnych linii kablowych oraz linii elektroenergetycznych;',
    ),
  ]),
  section('art:29/ust:1/pkt:28', 'art:29/ust:1', [
    p('obiektów małej architektury w miejscach publicznych;'),
  ]),
  section('art:29/ust:1/pkt:29', 'art:29/ust:1', [
    p(
      'obiektów gospodarczych związanych z produkcją rolną i uzupełniających zabudowę zagrodową w ramach istniejącej działki siedliskowej:',
    ),
  ]),
  section('art:29/ust:1/pkt:29/lit:a', 'art:29/ust:1/pkt:29', [p('płyt do składowania obornika,')]),
  section('art:29/ust:1/pkt:29/lit:b', 'art:29/ust:1/pkt:29', [
    p('szczelnych zbiorników na gnojówkę lub gnojowicę,'),
  ]),
  section('art:29/ust:1/pkt:29/lit:c', 'art:29/ust:1/pkt:29', [
    p(
      'naziemnych silosów na materiały sypkie, o pojemności do 250 m',
      sup('3'),
      'iwysokości nie większej niż 15 m,',
    ),
  ]),
  section('art:29/ust:1/pkt:29/lit:d', 'art:29/ust:1/pkt:29', [p('silosów na kiszonkę;')]),
  section('art:29/ust:1/pkt:30', 'art:29/ust:1', [
    p('stacji regazyfikacji LNG o pojemności zbiornika magazynowania gazu do 10 m', sup('3'), ';'),
  ]),
  section('art:29/ust:1/pkt:30a', 'art:29/ust:1', [
    p(
      'stacji regazyfikacji LNG o pojemności zbiornika magazynowania gazu równej lub przekraczającej 10 m',
      sup('3'),
      ', stanowiących tymczasowe obiekty budowlane niepołączone trwale z gruntem i przewidziane do rozbiórki lub przeniesienia w inne miejsce – w terminie określonym w zgłoszeniu, ale nie później niż przed upływem 2 lat od dnia rozpoczęcia budowy określonego w zgłoszeniu;',
    ),
  ]),
  section('art:29/ust:1/pkt:31', 'art:29/ust:1', [
    p(
      'stawów i zbiorników wodnych o powierzchni przekraczającej 1000 m',
      sup('2'),
      ' inieprzekraczającej 5000 m',
      sup('2'),
      'oraz głębokości nieprzekraczającej 3 m, położonych w całości na gruntach rolnych;',
    ),
  ]),
  section('art:29/ust:1/pkt:32', 'art:29/ust:1', [
    p(
      'jednokondygnacyjnych budynków gospodarczych i wiat o prostej konstrukcji, związanych z produkcją rolną, o powierzchni zabudowy do 300 m',
      sup('2'),
      ', przy rozpiętości konstrukcji nie większej niż 7 m i wysokości nie większej niż 7 m, których obszar oddziaływania mieści się w całości na działce lub działkach, na których zostały zaprojektowane;',
    ),
  ]),
  section('art:29/ust:1/pkt:33', 'art:29/ust:1', [
    p(
      'obiektów budowlanych służących przechowywaniu zboża o maksymalnej pojemności 5000 t, usytuowanych w całości w granicach administracyjnych portów morskich o podstawowym znaczeniu dla gospodarki narodowej, w rozumieniu art. 2 pkt 3 ustawy z dnia 20 grudnia 1996 r. o portach i przystaniach morskich  (Dz. U. z 2023 r. poz. 1796).',
    ),
  ]),
  section('art:29/ust:2', 'art:29', [
    p(
      'Nie wymaga decyzji o pozwoleniu na budowę oraz zgłoszenia, o którym mowa w art. 30, budowa:',
    ),
  ]),
  section('art:29/ust:2/pkt:1', 'art:29/ust:2', [
    p(
      'obiektów gospodarczych związanych z produkcją rolną i uzupełniających zabudowę zagrodową w ramach istniejącej działki siedliskowej:',
    ),
  ]),
  section('art:29/ust:2/pkt:1/lit:a', 'art:29/ust:2/pkt:1', [
    p(
      'parterowych budynków gospodarczych o powierzchni zabudowy do 35 m',
      sup('2'),
      ', przy rozpiętości konstrukcji nie większej niż 4,80 m,',
    ),
  ]),
  section('art:29/ust:2/pkt:1/lit:b', 'art:29/ust:2/pkt:1', [
    p('suszarni kontenerowych o powierzchni zabudowy do 21 m', sup('2'), ';'),
  ]),
  section('art:29/ust:2/pkt:2', 'art:29/ust:2', [
    p(
      'wiat o powierzchni zabudowy do 50 m',
      sup('2'),
      ', sytuowanych na działce, na której znajduje się budynek mieszkalny, lub przeznaczonej pod budownictwo mieszkaniowe, przy czym łączna liczba tych wiat na działce nie może przekraczać dwóch na każde 1000 m',
      sup('2'),
      ' powierzchni działki;',
    ),
  ]),
  section('art:29/ust:2/pkt:3', 'art:29/ust:2', [
    p(
      'wolno stojących altan o powierzchni zabudowy do 35 m',
      sup('2'),
      ', przy czym łączna liczba tych obiektów na działce nie może przekraczać dwóch na każde 500 m',
      sup('2'),
      ' powierzchni działki;',
    ),
  ]),
  section('art:29/ust:2/pkt:4', 'art:29/ust:2', [
    p(
      'altan działkowych i obiektów gospodarczych, o których mowa w ustawie z dnia 13 grudnia 2013 r. o rodzinnych ogrodach działkowych  (Dz. U. z 2021 r. poz. 1073);',
    ),
  ]),
  section('art:29/ust:2/pkt:5', 'art:29/ust:2', [p('wiat przystankowych i peronowych;')]),
  section('art:29/ust:2/pkt:6', 'art:29/ust:2', [
    p(
      'parterowych budynków o powierzchni zabudowy do 35 m',
      sup('2'),
      ', służących jako zaplecze do bieżącego utrzymania linii kolejowych, położonych na terenach stanowiących własność Skarbu Państwa, z wyjątkiem budynków sytuowanych na obszarze Natura 2000;',
    ),
  ]),
  section('art:29/ust:2/pkt:7', 'art:29/ust:2', [
    p(
      'stanowisk postojowych dla samochodów osobowych do 10 stanowisk włącznie, z wyjątkiem sytuowanych na obszarze Natura 2000;',
    ),
  ]),
  section('art:29/ust:2/pkt:8', 'art:29/ust:2', [
    p(
      'gospodarczych obiektów budowlanych o powierzchni zabudowy do 35 m',
      sup('2'),
      ', przy rozpiętości konstrukcji nie większej niż 4,80 m, oraz stawów i zbiorników wodnych o powierzchni nieprzekraczającej 500 m',
      sup('2'),
      ' i głębokości nieprzekraczającej 2 m od naturalnej powierzchni terenu przeznaczonych wyłącznie na cele gospodarki leśnej i położonych na gruntach leśnych Skarbu Państwa, z wyjątkiem sytuowanych na obszarze Natura 2000;',
    ),
  ]),
  section('art:29/ust:2/pkt:9', 'art:29/ust:2', [
    p('wolno stojących kabin telefonicznych, szaf i słupków telekomunikacyjnych;'),
  ]),
  section('art:29/ust:2/pkt:10', 'art:29/ust:2', [p('parkometrów z własnym zasilaniem;')]),
  section('art:29/ust:2/pkt:11', 'art:29/ust:2', [
    p('zjazdów z dróg powiatowych i gminnych oraz zatok parkingowych na tych drogach;'),
  ]),
  section('art:29/ust:2/pkt:12', 'art:29/ust:2', [
    p('przepustów o przekroju wewnętrznym do 0,85 m', sup('2'), ';'),
  ]),
  section('art:29/ust:2/pkt:13', 'art:29/ust:2', [
    p('przydomowych basenów i oczek wodnych o powierzchni do 50 m', sup('2'), ';'),
  ]),
  section('art:29/ust:2/pkt:14', 'art:29/ust:2', [
    p('obiektów budowlanych będących urządzeniami melioracji wodnych;'),
  ]),
  section('art:29/ust:2/pkt:15', 'art:29/ust:2', [
    p(
      'opasek brzegowych oraz innych sztucznych, powierzchniowych lub liniowych umocnień brzegów rzek i potoków górskich oraz brzegu morskiego, brzegu morskich wód wewnętrznych, niestanowiących konstrukcji oporowych;',
    ),
  ]),
  section('art:29/ust:2/pkt:16', 'art:29/ust:2', [
    p('pochylni przeznaczonych dla osób niepełnosprawnych;'),
  ]),
  section('art:29/ust:2/pkt:17', 'art:29/ust:2', [p('telekomunikacyjnych linii kablowych;')]),
  section('art:29/ust:2/pkt:17a', 'art:29/ust:2', [
    p(
      'sieci elektroenergetycznych obejmujących napięcie znamionowe nie wyższe niż 1 kV na istniejącej podbudowie słupowej;',
    ),
  ]),
  section('art:29/ust:2/pkt:18', 'art:29/ust:2', [
    p(
      'urządzeń pomiarowych, wraz z ogrodzeniami i drogami wewnętrznymi, Państwowego Gospodarstwa Wodnego Wody Polskie, państwowej służby hydrologiczno-meteorologicznej i państwowej służby geologicznej:',
    ),
  ]),
  section('art:29/ust:2/pkt:18/lit:a', 'art:29/ust:2/pkt:18', [
    p('posterunków: wodowskazowych, meteorologicznych, opadowych oraz wód podziemnych,'),
  ]),
  section('art:29/ust:2/pkt:18/lit:b', 'art:29/ust:2/pkt:18', [
    p('punktów: obserwacyjnych stanów wód podziemnych oraz monitoringu jakości wód podziemnych,'),
  ]),
  section('art:29/ust:2/pkt:18/lit:c', 'art:29/ust:2/pkt:18', [
    p('piezometrów obserwacyjnych i obudowanych źródeł;'),
  ]),
  section('art:29/ust:2/pkt:18a', 'art:29/ust:2', [
    p(
      'urządzeń pomiarowych wielkości przepływu wód i jakości wód w zakresie przewodności elektrolitycznej właściwej i temperatury umożliwiających szacowanie sumarycznego stężenia chlorków i siarczanów;',
    ),
  ]),
  section('art:29/ust:2/pkt:19', 'art:29/ust:2', [
    p(
      'obiektów małej architektury, z wyjątkiem obiektów małej architektury w miejscach publicznych;',
    ),
  ]),
  section('art:29/ust:2/pkt:20', 'art:29/ust:2', [
    p('ogrodzeń o wysokości nieprzekraczającej 2,20 m;'),
  ]),
  section('art:29/ust:2/pkt:21', 'art:29/ust:2', [
    p(
      'obiektów przeznaczonych do czasowego użytkowania w trakcie realizacji robót budowlanych, położonych na terenie budowy, oraz ustawianie barakowozów używanych przy wykonywaniu robót budowlanych, badaniach geologicznych i pomiarach geodezyjnych;',
    ),
  ]),
  section('art:29/ust:2/pkt:22', 'art:29/ust:2', [
    p(
      'tymczasowych obiektów budowlanych stanowiących wyłącznie eksponaty wystawowe, niepełniących jakichkolwiek funkcji użytkowych, usytuowanych na terenach przeznaczonych na ten cel;',
    ),
  ]),
  section('art:29/ust:2/pkt:23', 'art:29/ust:2', [
    p(
      'znaków geodezyjnych, a także obiektów triangulacyjnych, poza obszarem parków narodowych i rezerwatów przyrody;',
    ),
  ]),
  section('art:29/ust:2/pkt:24', 'art:29/ust:2', [
    p(
      'poligonowych obiektów budowlanych, w szczególności stanowisk obronnych, przepraw, budowli ziemnych, budowli fortyfikacyjnych, instalacji tymczasowych oraz obiektów kontenerowych, lokalizowanych na terenach zamkniętych wyznaczonych przez Ministra Obrony Narodowej do prowadzenia ćwiczeń wojskowych z wykorzystaniem obozowisk polowych oraz umocnień terenu do pozoracji bezpośredniego prowadzenia walki;',
    ),
  ]),
  section('art:29/ust:2/pkt:25', 'art:29/ust:2', [p('obudowy ujęć wód podziemnych;')]),
  section('art:29/ust:2/pkt:26', 'art:29/ust:2', [
    p(
      'punktów ładowania, w rozumieniu art. 2 pkt 17 ustawy z dnia 11 stycznia 2018 r. o elektromobilności i paliwach alternatywnych, z wyłączeniem infrastruktury ładowania drogowego transportu publicznego w rozumieniu art. 2 pkt 3 tej ustawy;',
    ),
  ]),
  section('art:29/ust:2/pkt:27', 'art:29/ust:2', [
    p(
      'urządzeń sytuowanych w pasie drogowym dróg publicznych, wraz z fundamentami, konstrukcjami wsporczymi oraz przynależnymi elementami wyposażenia:',
    ),
  ]),
  section('art:29/ust:2/pkt:27/lit:a', 'art:29/ust:2/pkt:27', [
    p(
      'służących do zarządzania drogami, w tym do wdrażania inteligentnych systemów transportowych,',
    ),
  ]),
  section('art:29/ust:2/pkt:27/lit:b', 'art:29/ust:2/pkt:27', [
    p('służących do zarządzania ruchem drogowym, w tym urządzeń bezpieczeństwa ruchu drogowego,'),
  ]),
  section('art:29/ust:2/pkt:27/lit:c', 'art:29/ust:2/pkt:27', [
    p(
      'o których mowa w art. 13o ust. 1 i art. 20g ust. 1 ustawy z dnia 21 marca 1985 r. o drogach publicznych;',
    ),
  ]),
  section('art:29/ust:2/pkt:28', 'art:29/ust:2', [
    p(
      'bankomatów, biletomatów, wpłatomatów, automatów sprzedających, automatów przechowujących przesyłki lub automatów służących do wykonywania innego rodzaju usług o wysokości do 3 m włącznie;',
    ),
  ]),
  section('art:29/ust:2/pkt:29', 'art:29/ust:2', [
    p('obiektów kontenerowych wraz z instalacjami i przyłączami oraz związanych z nimi sieciami:'),
  ]),
  section('art:29/ust:2/pkt:29/lit:a', 'art:29/ust:2/pkt:29', [p('elektroenergetycznymi,')]),
  section('art:29/ust:2/pkt:29/lit:b', 'art:29/ust:2/pkt:29', [p('wodociągowymi,')]),
  section('art:29/ust:2/pkt:29/lit:c', 'art:29/ust:2/pkt:29', [p('kanalizacji sanitarnej,')]),
  section('art:29/ust:2/pkt:29/lit:d', 'art:29/ust:2/pkt:29', [p('cieplnymi')]),
  section('art:29/ust:2/pkt:29/txt:1', 'art:29/ust:2/pkt:29', [
    p('– lokalizowanych na terenach zamkniętych wyznaczonych decyzją Ministra Obrony Narodowej;'),
  ]),
  section('art:29/ust:2/pkt:30', 'art:29/ust:2', [
    p(
      'naziemnych zbiorników będących obiektami budowlanymi, służących do przechowywania paliw płynnych klasy III, na potrzeby własne użytkownika, o pojemności do 5 m',
      sup('3'),
      ';',
    ),
  ]),
  section('art:29/ust:2/pkt:31', 'art:29/ust:2', [
    p('przydomowych tarasów naziemnych o powierzchni zabudowy do 35 m', sup('2'), ';'),
  ]),
  section('art:29/ust:2/pkt:32', 'art:29/ust:2', [
    p(
      'stawów i zbiorników wodnych o powierzchni nieprzekraczającej 1000 m',
      sup('2'),
      ' i głębokości nieprzekraczającej 3 m, położonych w całości na gruntach rolnych;',
    ),
  ]),
  section('art:29/ust:2/pkt:33', 'art:29/ust:2', [
    p(
      'jednokondygnacyjnych budynków gospodarczych i wiat o prostej konstrukcji, związanych z produkcją rolną, o powierzchni zabudowy do 150 m',
      sup('2'),
      ', przy rozpiętości konstrukcji nie większej niż 6 m i wysokości nie większej niż 7 m, których obszar oddziaływania mieści się w całości na działce lub działkach, na których zostały zaprojektowane.',
    ),
  ]),
  section('art:29/ust:3', 'art:29', [
    p(
      'Nie wymaga decyzji o pozwoleniu na budowę, natomiast wymaga zgłoszenia, o którym mowa w art. 30, wykonywanie robót budowlanych polegających na:',
    ),
  ]),
  section('art:29/ust:3/pkt:1', 'art:29/ust:3', [p('przebudowie:')]),
  section('art:29/ust:3/pkt:1/lit:a', 'art:29/ust:3/pkt:1', [
    p(
      'przegród zewnętrznych oraz elementów konstrukcyjnych budynków mieszkalnych jednorodzinnych, o ile nie prowadzi ona do zwiększenia obszaru oddziaływania obiektu poza działkę, na której budynek jest usytuowany,',
    ),
  ]),
  section('art:29/ust:3/pkt:1/lit:b', 'art:29/ust:3/pkt:1', [
    p('obiektów, o których mowa w ust. 1 pkt 2, 3, 9, 11-13 oraz 30,'),
  ]),
  section('art:29/ust:3/pkt:1/lit:c', 'art:29/ust:3/pkt:1', [
    p(
      'sieci gazowych oraz sieci elektroenergetycznych innych niż wymienione w ust. 1 pkt 2 lit. a i e,',
    ),
  ]),
  section('art:29/ust:3/pkt:1/lit:d', 'art:29/ust:3/pkt:1', [
    p(
      'dróg, torów kolejowych i urządzeń z nimi związanych, torów tramwajowych i urządzeń z nimi związanych,',
    ),
  ]),
  section('art:29/ust:3/pkt:1/lit:e', 'art:29/ust:3/pkt:1', [
    p('polegającej na dociepleniu budynków o wysokości powyżej 12 m i nie wyższych niż 25 m,'),
  ]),
  section('art:29/ust:3/pkt:1/lit:f', 'art:29/ust:3/pkt:1', [
    p(
      'instalacji odnawialnych źródeł energii o łącznej mocy zainstalowanej elektrycznej nie większej niż 1 MW wykorzystujących hydroenergię do wytwarzania energii elektrycznej w rozumieniu ustawy z dnia 20 lutego 2015 r. o odnawialnych źródłach energii  (Dz. U. z 2023 r. poz. 1436, 1597, 1681 i 1762);',
    ),
  ]),
  section('art:29/ust:3/pkt:2', 'art:29/ust:3', [p('remoncie:')]),
  section('art:29/ust:3/pkt:2/lit:a', 'art:29/ust:3/pkt:2', [
    p('budowli, których budowa wymaga uzyskania decyzji o pozwoleniu na budowę,'),
  ]),
  section('art:29/ust:3/pkt:2/lit:b', 'art:29/ust:3/pkt:2', [
    p(
      'budynków, których budowa wymaga uzyskania decyzji o pozwoleniu na budowę – w zakresie przegród zewnętrznych albo elementów konstrukcyjnych;',
    ),
  ]),
  section('art:29/ust:3/pkt:3', 'art:29/ust:3', [p('instalowaniu:')]),
  section('art:29/ust:3/pkt:3/lit:a', 'art:29/ust:3/pkt:3', [
    p(
      'na obiektach budowlanych stanowiących albo niestanowiących całości techniczno-użytkowej urządzeń, w tym antenowych konstrukcji wsporczych i instalacji radiokomunikacyjnych, a także związanego z tymi urządzeniami osprzętu i urządzeń zasilających, o wysokości powyżej 3 m,',
    ),
  ]),
  section('art:29/ust:3/pkt:3/lit:b', 'art:29/ust:3/pkt:3', [
    p(
      'krat na budynkach mieszkalnych wielorodzinnych, użyteczności publicznej i zamieszkania zbiorowego,',
    ),
  ]),
  section('art:29/ust:3/pkt:3/lit:c', 'art:29/ust:3/pkt:3', [
    p(
      'tablic i urządzeń reklamowych, z wyjątkiem reklam świetlnych i podświetlanych usytuowanych poza obszarem zabudowanym w rozumieniu przepisów o ruchu drogowym,',
    ),
  ]),
  section('art:29/ust:3/pkt:3/lit:d', 'art:29/ust:3/pkt:3', [
    p('wewnątrz i na zewnątrz użytkowanego budynku instalacji gazowych,'),
  ]),
  section('art:29/ust:3/pkt:3/lit:e', 'art:29/ust:3/pkt:3', [
    p(
      'mikroinstalacji biogazu rolniczego, o której mowa w art. 19 ust. 1 ustawy z dnia 20 lutego 2015 r. o odnawialnych źródłach energii.',
    ),
  ]),
  section('art:29/ust:4', 'art:29', [
    p(
      'Nie wymaga decyzji o pozwoleniu na budowę oraz zgłoszenia, o którym mowa w art. 30, wykonywanie robót budowlanych polegających na:',
    ),
  ]),
  section('art:29/ust:4/pkt:1', 'art:29/ust:4', [p('przebudowie:')]),
  section('art:29/ust:4/pkt:1/lit:a', 'art:29/ust:4/pkt:1', [
    p(
      'budynków, których budowa wymaga uzyskania decyzji o pozwoleniu na budowę, oraz budynków mieszkalnych jednorodzinnych, z wyłączeniem przebudowy przegród zewnętrznych oraz elementów konstrukcyjnych,',
    ),
  ]),
  section('art:29/ust:4/pkt:1/lit:b', 'art:29/ust:4/pkt:1', [
    p('obiektów, o których mowa w ust. 1 pkt 4-8, 10 i 14-29 oraz w ust. 2,'),
  ]),
  section('art:29/ust:4/pkt:1/lit:c', 'art:29/ust:4/pkt:1', [
    p('polegającej na dociepleniu budynków o wysokości nieprzekraczającej 12 m,'),
  ]),
  section('art:29/ust:4/pkt:1/lit:d', 'art:29/ust:4/pkt:1', [p('urządzeń budowlanych;')]),
  section('art:29/ust:4/pkt:2', 'art:29/ust:4', [p('remoncie:')]),
  section('art:29/ust:4/pkt:2/lit:a', 'art:29/ust:4/pkt:2', [
    p('obiektów budowlanych, z wyłączeniem remontu:'),
  ]),
  section('art:29/ust:4/pkt:2/lit:a/tir:1', 'art:29/ust:4/pkt:2/lit:a', [
    p('budowli, których budowa wymaga decyzji o pozwoleniu na budowę,'),
  ]),
  section('art:29/ust:4/pkt:2/lit:a/tir:2', 'art:29/ust:4/pkt:2/lit:a', [
    p(
      'budynków, których budowa wymaga decyzji o pozwoleniu na budowę – w zakresie przegród zewnętrznych albo elementów konstrukcyjnych,',
    ),
  ]),
  section('art:29/ust:4/pkt:2/lit:b', 'art:29/ust:4/pkt:2', [p('urządzeń budowlanych;')]),
  section('art:29/ust:4/pkt:3', 'art:29/ust:4', [p('instalowaniu:')]),
  section('art:29/ust:4/pkt:3/lit:a', 'art:29/ust:4/pkt:3', [
    p(
      'na obiektach budowlanych stanowiących albo niestanowiących całości techniczno-użytkowej urządzeń, w tym antenowych konstrukcji wsporczych i instalacji radiokomunikacyjnych, a także związanego z tymi urządzeniami osprzętu i urządzeń zasilających, o wysokości nieprzekraczającej 3 m,',
    ),
  ]),
  section('art:29/ust:4/pkt:3/lit:b', 'art:29/ust:4/pkt:3', [
    p(
      'krat na obiektach budowlanych, z wyłączeniem instalowania krat na budynkach mieszkalnych wielorodzinnych, użyteczności publicznej i zamieszkania zbiorowego,',
    ),
  ]),
  section('art:29/ust:4/pkt:3/lit:c', 'art:29/ust:4/pkt:3', [
    p(
      'pomp ciepła, wolno stojących kolektorów słonecznych, urządzeń fotowoltaicznych o mocy zainstalowanej elektrycznej nie większej niż 150 kW z zastrzeżeniem, że do urządzeń fotowoltaicznych o mocy zainstalowanej elektrycznej większej niż 6,5 kW stosuje się obowiązek uzgodnienia z rzeczoznawcą do spraw zabezpieczeń przeciwpożarowych pod względem zgodności z wymaganiami ochrony przeciwpożarowej, zwany dalej „uzgodnieniem pod względem ochrony przeciwpożarowej”, projektu tych urządzeń oraz zawiadomienia organów Państwowej Straży Pożarnej, o którym mowa w art. 56 ust. 1a,',
    ),
  ]),
  section('art:29/ust:4/pkt:3/lit:d', 'art:29/ust:4/pkt:3', [
    p('wewnątrz i na zewnątrz użytkowanego budynku instalacji, z wyłączeniem instalacji gazowych;'),
  ]),
  section('art:29/ust:4/pkt:4', 'art:29/ust:4', [
    p('utwardzaniu powierzchni gruntu na działkach budowlanych.'),
  ]),
  section('art:29/ust:5', 'art:29', [
    p(
      'Inwestor zamiast dokonania zgłoszenia dotyczącego budowy, o której mowa w ust. 1, lub robót budowlanych, o których mowa w ust. 3, może wystąpić z wnioskiem o wydanie decyzji o pozwoleniu na budowę.',
    ),
  ]),
  section('art:29/ust:5a', 'art:29', [
    p(
      'Jeżeli wykonywanie robót budowlanych, o których mowa w ust. 1-4, wymaga uzyskania zgody na odstępstwo od przepisów techniczno-budowlanych, o której mowa w art. 9, inwestor występuje z wnioskiem o wydanie decyzji o pozwoleniu na budowę.',
    ),
  ]),
  section('art:29/ust:6', 'art:29', [
    p(
      'Decyzji o pozwoleniu na budowę wymagają przedsięwzięcia, które wymagają przeprowadzenia oceny oddziaływania na środowisko, oraz przedsięwzięcia wymagające przeprowadzenia oceny oddziaływania na obszar Natura 2000, zgodnie z art. 59 ustawy z dnia 3 października 2008 r. o udostępnianiu informacji o środowisku i jego ochronie, udziale społeczeństwa w ochronie środowiska oraz o ocenach oddziaływania na środowisko, z wyłączeniem przedsięwzięć, o których mowa w ust. 1 pkt 17-19.',
    ),
  ]),
  section('art:29/ust:7', 'art:29', [
    p('Roboty budowlane, o których mowa w ust. 1-4, wykonywane:'),
  ]),
  section('art:29/ust:7/pkt:1', 'art:29/ust:7', [
    p(
      'przy obiekcie budowlanym wpisanym do rejestru zabytków – wymagają decyzji o pozwoleniu na budowę,',
    ),
  ]),
  section('art:29/ust:7/pkt:2', 'art:29/ust:7', [
    p('na obszarze wpisanym do rejestru zabytków – wymagają dokonania zgłoszenia'),
  ]),
  section('art:29/ust:7/txt:1', 'art:29/ust:7', [
    p(
      '– przy czym do wniosku o decyzję o pozwoleniu na budowę oraz zgłoszenia należy dołączyć pozwolenie właściwego wojewódzkiego konserwatora zabytków wydane na podstawie przepisów o ochronie zabytków i opiece nad zabytkami.',
    ),
  ]),
  section('art:29/ust:8', 'art:29', [
    p(
      'Przepisów ust. 6 i 7 nie stosuje się do przedsięwzięć, o których mowa w ust. 1 pkt 7, polegających na budowie i przebudowie przenośnych wolno stojących masztów antenowych, w przypadku, gdy inwestorem jest przedsiębiorca telekomunikacyjny lub podmiot, o którym mowa w art. 4 ustawy z dnia 16 lipca 2004 r. – Prawo telekomunikacyjne  (Dz. U. z 2024 r. poz. 34).',
    ),
  ]),
  section('art:30', 'rozdz:4', null),
  section('art:30/ust:1', 'art:30', [p('(uchylony)')], { status: repealedSection }),
  section('art:30/ust:1a', 'art:30', [p('(uchylony)')], { status: repealedSection }),
  section('art:30/ust:1b', 'art:30', [
    p(
      'Zgłoszenia budowy lub wykonywania innych robót budowlanych dokonuje się organowi administracji architektoniczno-budowlanej.',
    ),
  ]),
  section('art:30/ust:2', 'art:30', [
    p(
      'W zgłoszeniu należy określić rodzaj, zakres, miejsce i sposób wykonywania robót budowlanych oraz termin ich rozpoczęcia.',
    ),
  ]),
  section('art:30/ust:2a', 'art:30', [p('Do zgłoszenia należy dołączyć:')]),
  section('art:30/ust:2a/pkt:1', 'art:30/ust:2a', [
    p('oświadczenie, o którym mowa w art. 32 ust. 4 pkt 2;'),
  ]),
  section('art:30/ust:2a/pkt:2', 'art:30/ust:2a', [
    p('odpowiednie szkice lub rysunki – w zależności od potrzeb;'),
  ]),
  section('art:30/ust:2a/pkt:3', 'art:30/ust:2a', [
    p(
      'pozwolenia, uzgodnienia i opinie, których obowiązek dołączenia wynika z przepisów odrębnych ustaw, w szczególności decyzję o środowiskowych uwarunkowaniach, zgodnie z art. 72 ust. 3 ustawy z dnia 3 października 2008 r. o udostępnianiu informacji o środowisku i jego ochronie, udziale społeczeństwa w ochronie środowiska oraz o ocenach oddziaływania na środowisko, lub kopie tych pozwoleń, uzgodnień, opinii i innych dokumentów;',
    ),
  ]),
  section('art:30/ust:2a/pkt:3a', 'art:30/ust:2a', [
    p(
      'dokumentację techniczną zawierającą rozwiązania zapewniające nośność i stateczność konstrukcji, bezpieczeństwo ludzi i mienia oraz bezpieczeństwo pożarowe, której zakres i treść powinna być dostosowana do specyfiki i charakteru obiektu oraz stopnia skomplikowania robót budowlanych, wykonaną przez projektanta posiadającego odpowiednie uprawnienia budowlane – w przypadku budowy, o której mowa w art. 29 ust. 1 pkt 32 i 33;',
    ),
  ]),
  section('art:30/ust:2a/pkt:4', 'art:30/ust:2a', [
    p(
      'projekt zagospodarowania działki lub terenu wraz z opisem technicznym instalacji, wykonany przez projektanta posiadającego odpowiednie uprawnienia budowlane w przypadku:',
    ),
  ]),
  section('art:30/ust:2a/pkt:4/lit:a', 'art:30/ust:2a/pkt:4', [
    p('budowy, o której mowa w art. 29 ust. 1 pkt 9, 23, 30 i 30a, oraz'),
  ]),
  section('art:30/ust:2a/pkt:4/lit:b', 'art:30/ust:2a/pkt:4', [
    p('instalowania, o którym mowa w art. 29 ust. 3 pkt 3 lit. e;'),
  ]),
  section('art:30/ust:2a/pkt:5', 'art:30/ust:2a', [
    p(
      'projekt zagospodarowania działki lub terenu, wykonany przez projektanta posiadającego wymagane uprawnienia budowlane, w przypadku budowy, o której mowa w art. 29 ust. 1 pkt 27 i 28;',
    ),
  ]),
  section('art:30/ust:2a/pkt:6', 'art:30/ust:2a', [
    p(
      'w przypadku budowy, o której mowa w art. 29 ust. 1 pkt 1a – oświadczenie inwestora, że planowana budowa jest prowadzona w celu zaspokojenia własnych potrzeb mieszkaniowych, złożone pod rygorem odpowiedzialności karnej za złożenie fałszywego oświadczenia wynikającej z art. 233 § 6 ustawy z dnia 6 czerwca 1997 r. – Kodeks karny  (Dz. U. z 2024 r. poz. 17); składający oświadczenie jest obowiązany do zawarcia w nim klauzuli o następującej treści: „Jestem świadomy(-ma) odpowiedzialności karnej za złożenie fałszywego oświadczenia.”; klauzula ta zastępuje pouczenie organu o odpowiedzialności karnej za składanie fałszywych oświadczeń;',
    ),
  ]),
  section('art:30/ust:2a/pkt:7', 'art:30/ust:2a', [p('oświadczenie inwestora, że:')]),
  section('art:30/ust:2a/pkt:7/lit:a', 'art:30/ust:2a/pkt:7', [
    p(
      'przyjmuje odpowiedzialność za kierowanie budową w przypadku nieustanowienia kierownika budowy,',
    ),
  ]),
  section('art:30/ust:2a/pkt:7/lit:b', 'art:30/ust:2a/pkt:7', [
    p('dokumentacja dołączona do zgłoszenia jest kompletna'),
  ]),
  section('art:30/ust:2a/pkt:7/txt:1', 'art:30/ust:2a/pkt:7', [
    p('– w przypadku budowy, o której mowa w art. 29 ust. 1 pkt 1a.'),
  ]),
  section('art:30/ust:3', 'art:30', [
    p(
      'Projekt zagospodarowania działki lub terenu, w przypadku budowy instalacji gazowej, o której mowa w art. 29 ust. 1 pkt 9, 30 i 30a, oraz instalowania, o którym mowa w art. 29 ust. 3 pkt 3 lit. e, uzgadnia się pod względem ochrony przeciwpożarowej. W przypadku instalowania, o którym mowa w art. 29 ust. 3 pkt 3 lit. e, stosuje się ponadto obowiązek zawiadomienia organów Państwowej Straży Pożarnej, o którym mowa w art. 56 ust. 1a.',
    ),
  ]),
  section('art:30/ust:3a', 'art:30', [
    p(
      'Uzgodnienie, o którym mowa w ust. 3, albo jego kopię, dołącza się do projektu zagospodarowania działki lub terenu.',
    ),
  ]),
  section('art:30/ust:4', 'art:30', [p('(uchylony)')], { status: repealedSection }),
  section('art:30/ust:4a', 'art:30', [
    p(
      'W zgłoszeniu przebudowy, o której mowa w art. 24ga ust. 6 ustawy z dnia 21 marca 1985 r. o drogach publicznych, drogi lub jej odcinka, o których mowa w art. 24ga ust. 1 pkt 1 i 2 tej ustawy, należy ponadto przedstawić:',
    ),
  ]),
  section('art:30/ust:4a/pkt:1', 'art:30/ust:4a', [
    p(
      'wynik audytu bezpieczeństwa ruchu drogowego, o którym mowa w art. 24l ust. 1 ustawy z dnia 21 marca 1985 r. o drogach publicznych, albo jego kopię;',
    ),
  ]),
  section('art:30/ust:4a/pkt:2', 'art:30/ust:4a', [
    p(
      'uzasadnienie zarządcy drogi, o którym mowa w art. 24l ust. 4 ustawy z dnia 21 marca 1985 r. o drogach publicznych, albo jego kopię.',
    ),
  ]),
  section('art:30/ust:4aa', 'art:30', [
    p(
      'W zgłoszeniu przebudowy, o której mowa w art. 24ga ust. 6 ustawy z dnia 21 marca 1985 r. o drogach publicznych, drogi krajowej lub jej odcinka innych niż wymienione w art. 24ga ust. 1 pkt 1 i 2 tej ustawy albo drogi wojewódzkiej lub jej odcinka należy ponadto przedstawić:',
    ),
  ]),
  section('art:30/ust:4aa/pkt:1', 'art:30/ust:4aa', [
    p(
      'wynik audytu bezpieczeństwa ruchu drogowego, o którym mowa w art. 24l ust. 1 ustawy z dnia 21 marca 1985 r. o drogach publicznych, albo jego kopię, a także uzasadnienie zarządcy drogi, o którym mowa w art. 24l ust. 4 tej ustawy, albo jego kopię albo',
    ),
  ]),
  section('art:30/ust:4aa/pkt:2', 'art:30/ust:4aa', [
    p(
      'oświadczenie zarządcy drogi, że nie ubiega się i nie będzie się ubiegał o dofinansowanie zamierzenia budowlanego z budżetu Unii Europejskiej.',
    ),
  ]),
  section('art:30/ust:4b', 'art:30', [
    p(
      'Do zgłoszenia budowy, o której mowa w art. 29 ust. 1 pkt 1-4, należy dołączyć dokumenty, o których mowa w art. 33 ust. 2 pkt 1-4. Organ administracji architektoniczno-budowlanej po otrzymaniu zgłoszenia dokonuje jego sprawdzenia w zakresie, o którym mowa w art. 35 ust. 1.',
    ),
  ]),
  section('art:30/ust:4c', 'art:30', [
    p(
      'Do zgłoszenia przebudowy, o której mowa w art. 29 ust. 3 pkt 1 lit. a, oraz instalowania, o którym mowa w art. 29 ust. 3 pkt 3 lit. d, należy dołączyć dokumenty, o których mowa w art. 33 ust. 2 pkt 1, 2 i 4. Organ administracji architektoniczno-budowlanej po otrzymaniu zgłoszenia dokonuje jego sprawdzenia w zakresie, o którym mowa w art. 35 ust. 1.',
    ),
  ]),
  section('art:30/ust:4d', 'art:30', [
    p('Zgłoszenia budowy lub wykonywania innych robót budowlanych dokonuje się w:'),
  ]),
  section('art:30/ust:4d/pkt:1', 'art:30/ust:4d', [p('postaci papierowej albo')]),
  section('art:30/ust:4d/pkt:2', 'art:30/ust:4d', [
    p('formie dokumentu elektronicznego za pośrednictwem portalu e-Budownictwo.'),
  ]),
  section('art:30/ust:4e', 'art:30', [
    p(
      'Minister właściwy do spraw budownictwa, planowania i zagospodarowania przestrzennego oraz mieszkalnictwa określi, w drodze rozporządzenia, wzór formularza zgłoszenia budowy lub wykonywania innych robót budowlanych, w tym w formie dokumentu elektronicznego w rozumieniu ustawy z dnia 17 lutego 2005 r. o informatyzacji działalności podmiotów realizujących zadania publiczne, mając na względzie konieczność zapewnienia przejrzystości danych zamieszczanych przy jego wypełnianiu.',
    ),
  ]),
  section('art:30/ust:4f', 'art:30', [
    p(
      'Formularz zgłoszenia, o którym mowa w ust. 4d, w formie dokumentu elektronicznego Główny Inspektor Nadzoru Budowlanego udostępnia na portalu e-Budownictwo.',
    ),
  ]),
  section('art:30/ust:5', 'art:30', [
    p(
      'Zgłoszenia należy dokonać przed terminem zamierzonego rozpoczęcia robót budowlanych. Organ administracji architektoniczno-budowlanej, w terminie 21 dni od dnia doręczenia zgłoszenia, może, w drodze decyzji, wnieść sprzeciw. Do wykonywania robót budowlanych można przystąpić, jeżeli organ administracji architektoniczno-budowlanej nie wniósł sprzeciwu w tym terminie.',
    ),
  ]),
  section('art:30/ust:5a', 'art:30', [p('(uchylony)')], { status: repealedSection }),
  section('art:30/ust:5aa', 'art:30', [
    p(
      'Organ administracji architektoniczno-budowlanej może z urzędu, przed upływem terminu, o którym mowa w ust. 5, wydać zaświadczenie o braku podstaw do wniesienia sprzeciwu. Wydanie zaświadczenia wyłącza możliwość wniesienia sprzeciwu, o którym mowa w ust. 6 i 7, oraz uprawnia inwestora do rozpoczęcia robót budowlanych. Przepis ust. 5e stosuje się odpowiednio.',
    ),
  ]),
  section('art:30/ust:5b', 'art:30', [
    p(
      'W przypadku nierozpoczęcia wykonywania robót budowlanych przed upływem 3 lat od określonego w zgłoszeniu terminu ich rozpoczęcia, rozpoczęcie tych robót może nastąpić po dokonaniu ponownego zgłoszenia.',
    ),
  ]),
  section('art:30/ust:5c', 'art:30', [
    p(
      'W razie konieczności uzupełnienia zgłoszenia organ administracji architektoniczno-budowlanej nakłada na zgłaszającego, w drodze postanowienia, obowiązek uzupełnienia, w określonym terminie, brakujących dokumentów, a w przypadku ich nieuzupełnienia – wnosi sprzeciw w drodze decyzji.',
    ),
  ]),
  section('art:30/ust:5d', 'art:30', [
    p(
      'Nałożenie obowiązku, o którym mowa w ust. 5c, przerywa bieg terminu, o którym mowa w ust. 5.',
    ),
  ]),
  section('art:30/ust:5e', 'art:30', [
    p(
      'W przypadku gdy organ administracji architektoniczno-budowlanej nie wniósł sprzeciwu, projekt zagospodarowania działki lub terenu oraz projekt architektoniczno-budowlany dotyczący budowy, o której mowa w art. 29 ust. 1 pkt 1-4, oraz przebudowy, o której mowa w art. 29 ust. 3 pkt 1 lit. a, oraz instalowania, o którym mowa w art. 29 ust. 3 pkt 3 lit. d, podlegają ostemplowaniu. Organ administracji architektoniczno-budowlanej dokonuje ostemplowania niezwłocznie po upływie terminu na wniesienie sprzeciwu.',
    ),
  ]),
  section('art:30/ust:5f', 'art:30', [
    p(
      'Do wykonywania robót budowlanych polegających na budowie lub przebudowie przenośnych wolno stojących masztów antenowych w przypadku, gdy inwestorem jest podmiot, o którym mowa w art. 29 ust. 8, można przystąpić w terminie 3 dni roboczych następujących po dniu doręczenia organowi administracji architektoniczno-budowlanej zgłoszenia, o którym mowa w ust. 1b.',
    ),
  ]),
  section('art:30/ust:5g', 'art:30', [
    p(
      'Organ administracji architektoniczno-budowlanej może wnieść sprzeciw do zgłoszenia, o którym mowa w ust. 5f, w terminie 14 dni od dnia doręczenia zgłoszenia wyłącznie w przypadku, gdy wykonanie robót budowlanych lub obiektu objętego zgłoszeniem może spowodować zagrożenie bezpieczeństwa ludzi lub mienia.',
    ),
  ]),
  section('art:30/ust:5h', 'art:30', [p('(uchylony)')], { status: repealedSection }),
  section('art:30/ust:5i', 'art:30', [
    p(
      'Przepisy ust. 5f i 5g oraz art. 29 ust. 8 stosuje się podczas stanu zagrożenia epidemicznego, stanu epidemii albo stanu klęski żywiołowej.',
    ),
  ]),
  section('art:30/ust:5j', 'art:30', [
    p(
      'Do zgłoszenia budowy, o której mowa w art. 29 ust. 1 pkt 1a, przepisów ust. 4b zdanie drugie, ust. 5 zdanie drugie i trzecie, ust. 5aa, 5c, 5d i 6-7 nie stosuje się.',
    ),
  ]),
  section('art:30/ust:5k', 'art:30', [
    p(
      'Do budowy, o której mowa w art. 29 ust. 1 pkt 1a, można przystąpić po doręczeniu zgłoszenia organowi administracji architektoniczno-budowlanej.',
    ),
  ]),
  section('art:30/ust:6', 'art:30', [
    p('Organ administracji architektoniczno-budowlanej wnosi sprzeciw, jeżeli:'),
  ]),
  section('art:30/ust:6/pkt:1', 'art:30/ust:6', [
    p(
      'zgłoszenie dotyczy budowy lub wykonywania robót budowlanych objętych obowiązkiem uzyskania decyzji o pozwoleniu na budowę;',
    ),
  ]),
  section('art:30/ust:6/pkt:2', 'art:30/ust:6', [
    p(
      'budowa lub wykonywanie robót budowlanych objętych zgłoszeniem narusza ustalenia miejscowego planu zagospodarowania przestrzennego, decyzji o warunkach zabudowy, inne akty prawa miejscowego lub inne przepisy;',
    ),
  ]),
  section('art:30/ust:6/pkt:3', 'art:30/ust:6', [
    p(
      'zgłoszenie dotyczy budowy tymczasowego obiektu budowlanego, o którym mowa w art. 29 ust. 1 pkt 7, w miejscu, w którym taki obiekt istnieje;',
    ),
  ]),
  section('art:30/ust:6/pkt:4', 'art:30/ust:6', [
    p('roboty budowlane zostały rozpoczęte z naruszeniem ust. 5.'),
  ]),
  section('art:30/ust:6a', 'art:30', [
    p(
      'Za dzień wniesienia sprzeciwu uznaje się dzień nadania decyzji w placówce pocztowej operatora pocztowego, o którym mowa w art. 3 pkt 12 ustawy z dnia 23 listopada 2012 r. – Prawo pocztowe, albo, w przypadku doręczenia na adres do doręczeń elektronicznych, o którym mowa w art. 2 pkt 1 ustawy z dnia 18 listopada 2020 r. o doręczeniach elektronicznych, dzień wystawienia dowodu wysłania, o którym mowa w art. 40 tej ustawy, albo, w przypadku skorzystania z publicznej usługi hybrydowej, o której mowa w art. 2 pkt 7 tej ustawy, dzień odebrania dokumentu elektronicznego przez operatora wyznaczonego.',
    ),
  ]),
  section('art:30/ust:7', 'art:30', [
    p(
      'Organ administracji architektoniczno-budowlanej może nałożyć, w drodze decyzji, o której mowa w ust. 5, obowiązek uzyskania pozwolenia na wykonanie określonego obiektu lub robót budowlanych objętych obowiązkiem zgłoszenia, jeżeli ich realizacja może naruszać ustalenia miejscowego planu zagospodarowania przestrzennego, decyzji o warunkach zabudowy lub spowodować:',
    ),
  ]),
  section('art:30/ust:7/pkt:1', 'art:30/ust:7', [p('zagrożenie bezpieczeństwa ludzi lub mienia;')]),
  section('art:30/ust:7/pkt:2', 'art:30/ust:7', [
    p('pogorszenie stanu środowiska lub stanu zachowania zabytków;'),
  ]),
  section('art:30/ust:7/pkt:3', 'art:30/ust:7', [p('pogorszenie warunków zdrowotno-sanitarnych;')]),
  section('art:30/ust:7/pkt:4', 'art:30/ust:7', [
    p('wprowadzenie, utrwalenie, zwiększenie ograniczeń lub uciążliwości dla terenów sąsiednich.'),
  ]),
  section('art:34', 'rozdz:4', null),
  section('art:34/ust:1', 'art:34', [
    p(
      'Projekt budowlany powinien spełniać wymagania określone w decyzji o warunkach zabudowy i zagospodarowania terenu, jeżeli jest ona wymagana zgodnie z przepisami o planowaniu i zagospodarowaniu przestrzennym, lub w pozwoleniach, o których mowa w art. 23 ust. 1 i art. 26 ust. 1, oraz decyzji, o której mowa w art. 27 ust. 1 ustawy z dnia 21 marca 1991 r. o obszarach morskich Rzeczypospolitej Polskiej i administracji morskiej, jeżeli są one wymagane.',
    ),
  ]),
  section('art:34/ust:2', 'art:34', [
    p(
      'Zakres i treść projektu budowlanego powinny być dostosowane do specyfiki i charakteru obiektu, stopnia skomplikowania robót budowlanych oraz w zależności od przeznaczenia projektowanego obiektu określać niezbędne warunki do korzystania z obiektu przez osoby ze szczególnymi potrzebami, o których mowa w ustawie z dnia 19 lipca 2019 r. o zapewnianiu dostępności osobom ze szczególnymi potrzebami.',
    ),
  ]),
  section('art:34/ust:2a', 'art:34', [
    p('Zakres i treść projektu budowlanego uwzględniają warunki ochrony przeciwpożarowej.'),
  ]),
  section('art:34/ust:2b', 'art:34', [
    p(
      'Uprawnienia budowlane do projektowania w odpowiedniej specjalności, o których mowa w art. 15a, uprawniają do sporządzania projektu budowlanego w zakresie tej specjalności.',
    ),
  ]),
  section('art:34/ust:2c', 'art:34', [p('Uprawnienia budowlane do projektowania w specjalności:')]),
  section('art:34/ust:2c/pkt:1', 'art:34/ust:2c', [p('architektonicznej lub')]),
  section('art:34/ust:2c/pkt:2', 'art:34/ust:2c', [
    p(
      'konstrukcyjno-budowlanej uprawniające do sporządzania projektów w zakresie rozwiązań architektonicznych',
    ),
  ]),
  section('art:34/ust:2c/txt:1', 'art:34/ust:2c', [
    p(
      '– uprawniają do sporządzania projektu zagospodarowania działki lub terenu w odniesieniu do budynków, o których mowa w art. 29 ust. 1 pkt 1a.',
    ),
  ]),
  section('art:34/ust:3', 'art:34', [p('Projekt budowlany zawiera:')]),
  section('art:34/ust:3/pkt:1', 'art:34/ust:3', [
    p(
      'projekt zagospodarowania działki lub terenu sporządzony na aktualnej mapie do celów projektowych lub jej kopii, obejmujący:',
    ),
  ]),
  section('art:34/ust:3/pkt:1/lit:a', 'art:34/ust:3/pkt:1', [
    p('określenie granic działki lub terenu,'),
  ]),
  section('art:34/ust:3/pkt:1/lit:b', 'art:34/ust:3/pkt:1', [
    p(
      'usytuowanie, obrys i układy istniejących i projektowanych obiektów budowlanych, w tym sieci uzbrojenia terenu, oraz urządzeń budowlanych sytuowanych poza obiektem budowlanym,',
    ),
  ]),
  section('art:34/ust:3/pkt:1/lit:c', 'art:34/ust:3/pkt:1', [
    p('sposób odprowadzania lub oczyszczania ścieków,'),
  ]),
  section('art:34/ust:3/pkt:1/lit:d', 'art:34/ust:3/pkt:1', [
    p(
      'układ komunikacyjny i układ zieleni, ze wskazaniem charakterystycznych elementów, wymiarów, rzędnych i wzajemnych odległości obiektów, w nawiązaniu do istniejącej i projektowanej zabudowy terenów sąsiednich,',
    ),
  ]),
  section('art:34/ust:3/pkt:1/lit:e', 'art:34/ust:3/pkt:1', [
    p('informację o obszarze oddziaływania obiektu;'),
  ]),
  section('art:34/ust:3/pkt:2', 'art:34/ust:3', [
    p('projekt architektoniczno-budowlany obejmujący:'),
  ]),
  section('art:34/ust:3/pkt:2/lit:a', 'art:34/ust:3/pkt:2', [
    p(
      'układ przestrzenny oraz formę architektoniczną istniejących i projektowanych obiektów budowlanych,',
    ),
  ]),
  section('art:34/ust:3/pkt:2/lit:b', 'art:34/ust:3/pkt:2', [
    p(
      'zamierzony sposób użytkowania obiektów budowlanych, w tym liczbę projektowanych do wydzielenia lokali, z wyszczególnieniem lokali mieszkalnych,',
    ),
  ]),
  section('art:34/ust:3/pkt:2/lit:c', 'art:34/ust:3/pkt:2', [
    p('charakterystyczne parametry techniczne obiektów budowlanych,'),
  ]),
  section('art:34/ust:3/pkt:2/lit:d', 'art:34/ust:3/pkt:2', [
    p('opinię geotechniczną oraz informację o sposobie posadowienia obiektu budowlanego,'),
  ]),
  section('art:34/ust:3/pkt:2/lit:e', 'art:34/ust:3/pkt:2', [
    p(
      'projektowane rozwiązania materiałowe i techniczne mające wpływ na otoczenie, w tym środowisko,',
    ),
  ]),
  section('art:34/ust:3/pkt:2/lit:f', 'art:34/ust:3/pkt:2', [p('charakterystykę ekologiczną,')]),
  section('art:34/ust:3/pkt:2/lit:g', 'art:34/ust:3/pkt:2', [
    p(
      'informację o wyposażeniu technicznym budynku, w tym projektowanym źródle lub źródłach ciepła do ogrzewania i przygotowania ciepłej wody użytkowej,',
    ),
  ]),
  section('art:34/ust:3/pkt:2/lit:h', 'art:34/ust:3/pkt:2', [
    p(
      'opis dostępności dla osób niepełnosprawnych, o których mowa w art. 1 Konwencji o prawach osób niepełnosprawnych, sporządzonej w Nowym Jorku dnia 13 grudnia 2006 r., w tym osób starszych – w przypadku obiektów budowlanych, o których mowa w art. 5 ust. 1 pkt 4,',
    ),
  ]),
  section('art:34/ust:3/pkt:2/lit:i', 'art:34/ust:3/pkt:2', [
    p(
      'informację o minimalnym udziale lokali mieszkalnych, o których mowa w art. 5 ust. 1 pkt 4a – w przypadku budynków mieszkalnych wielorodzinnych,',
    ),
  ]),
  section('art:34/ust:3/pkt:2/lit:j', 'art:34/ust:3/pkt:2', [
    p(
      'postanowienie udzielające zgody na odstępstwo, o którym mowa w art. 9, jeżeli zostało wydane;',
    ),
  ]),
  section('art:34/ust:3/pkt:3', 'art:34/ust:3', [p('projekt techniczny obejmujący:')]),
  section('art:34/ust:3/pkt:3/lit:a', 'art:34/ust:3/pkt:3', [
    p(
      'projektowane rozwiązania konstrukcyjne obiektu wraz z wynikami obliczeń statyczno-wytrzymałościowych,',
    ),
  ]),
  section('art:34/ust:3/pkt:3/lit:b', 'art:34/ust:3/pkt:3', [
    p('charakterystykę energetyczną – w przypadku budynków,'),
  ]),
  section('art:34/ust:3/pkt:3/lit:c', 'art:34/ust:3/pkt:3', [
    p('projektowane niezbędne rozwiązania techniczne oraz materiałowe,'),
  ]),
  section('art:34/ust:3/pkt:3/lit:d', 'art:34/ust:3/pkt:3', [
    p(
      'w zależności od potrzeb – dokumentację geologiczno-inżynierską lub geotechniczne warunki posadowienia obiektów budowlanych,',
    ),
  ]),
  section('art:34/ust:3/pkt:3/lit:e', 'art:34/ust:3/pkt:3', [p('inne opracowania projektowe;')]),
  section('art:34/ust:3/pkt:4', 'art:34/ust:3', [
    p(
      'w zależności od potrzeb – w przypadku drogi krajowej lub wojewódzkiej – oświadczenie właściwego zarządcy drogi o możliwości połączenia działki z drogą, zgodnie z przepisami o drogach publicznych;',
    ),
  ]),
  section('art:34/ust:3/pkt:5', 'art:34/ust:3', [
    p('opinie, uzgodnienia, pozwolenia i inne dokumenty, o których mowa w art. 33 ust. 2 pkt 1.'),
  ]),
  section('art:34/ust:3a', 'art:34', [
    p(
      'Przepisu ust. 3 pkt 1 nie stosuje się do projektu budowlanego przebudowy lub montażu obiektu budowlanego, jeżeli, zgodnie z przepisami o zagospodarowaniu przestrzennym, nie jest wymagane ustalenie warunków zabudowy i zagospodarowania terenu.',
    ),
  ]),
  section('art:34/ust:3b', 'art:34', [
    p(
      'Przepisów ust. 3 pkt 2 i 3 nie stosuje się do projektu budowlanego budowy lub przebudowy urządzeń budowlanych oraz sieci uzbrojenia terenu, jeżeli całość problematyki może być przedstawiona w projekcie zagospodarowania działki lub terenu.',
    ),
  ]),
  section('art:34/ust:3c', 'art:34', [
    p(
      'Projekt techniczny musi być zgodny z projektem zagospodarowania działki lub terenu oraz projektem architektoniczno-budowlanym.',
    ),
  ]),
  section('art:34/ust:3d', 'art:34', [
    p(
      'Do projektu zagospodarowania działki lub terenu, projektu architektoniczno-budowlanego oraz projektu technicznego dołącza się:',
    ),
  ]),
  section('art:34/ust:3d/pkt:1', 'art:34/ust:3d', [
    p(
      'kopię decyzji o nadaniu projektantowi lub projektantowi sprawdzającemu, jeżeli jest wymagany, uprawnień budowlanych w odpowiedniej specjalności potwierdzoną za zgodność z oryginałem przez sporządzającego projekt;',
    ),
  ]),
  section('art:34/ust:3d/pkt:2', 'art:34/ust:3d', [
    p('kopię zaświadczenia, o którym mowa w art. 12 ust. 7, aktualnego na dzień:'),
  ]),
  section('art:34/ust:3d/pkt:2/lit:a', 'art:34/ust:3d/pkt:2', [
    p('opracowania projektu – w przypadku projektanta,'),
  ]),
  section('art:34/ust:3d/pkt:2/lit:b', 'art:34/ust:3d/pkt:2', [
    p('sprawdzenia projektu – w przypadku projektanta sprawdzającego;'),
  ]),
  section('art:34/ust:3d/pkt:3', 'art:34/ust:3d', [
    p(
      'oświadczenie projektanta o sporządzeniu projektu zgodnie z obowiązującymi przepisami i zasadami wiedzy technicznej.',
    ),
  ]),
  section('art:34/ust:3da', 'art:34', [p('Wymogu dołączenia kopii:')]),
  section('art:34/ust:3da/pkt:1', 'art:34/ust:3da', [
    p(
      'uprawnień budowlanych w odpowiedniej specjalności, o którym mowa w ust. 3d pkt 1 – nie stosuje się do uprawnień budowlanych wpisanych do centralnego rejestru osób posiadających uprawnienia budowlane;',
    ),
  ]),
  section('art:34/ust:3da/pkt:2', 'art:34/ust:3da', [
    p(
      'zaświadczenia, o którym mowa w ust. 3d pkt 2 – nie stosuje się do osób wpisanych do centralnego rejestru osób posiadających uprawnienia budowlane.',
    ),
  ]),
  section('art:34/ust:3e', 'art:34', [
    p(
      'W oświadczeniu, o którym mowa w ust. 3d pkt 3, wskazuje się również imiona, nazwiska, numer uprawnień budowlanych lub numer decyzji o nadaniu uprawnień budowlanych:',
    ),
  ]),
  section('art:34/ust:3e/pkt:1', 'art:34/ust:3e', [
    p(
      'osób, o których mowa w art. 20 ust. 1 pkt 1a, biorących udział w opracowaniu projektu, do którego dołączone jest oświadczenie;',
    ),
  ]),
  section('art:34/ust:3e/pkt:2', 'art:34/ust:3e', [
    p(
      'projektantów sprawdzających, którzy dokonali sprawdzenia projektu, do którego dołączone jest oświadczenie.',
    ),
  ]),
  section('art:34/ust:3f', 'art:34', [
    p(
      'Projekt budowlany, w tym projekt zagospodarowania działki lub terenu, projekt architektoniczno-budowlany oraz projekt techniczny, sporządza się w postaci:',
    ),
  ]),
  section('art:34/ust:3f/pkt:1', 'art:34/ust:3f', [p('papierowej albo')]),
  section('art:34/ust:3f/pkt:2', 'art:34/ust:3f', [p('elektronicznej.')]),
  section('art:34/ust:4', 'art:34', [
    p(
      'Projekt zagospodarowania działki lub terenu oraz projekt architektoniczno-budowlany podlegają zatwierdzeniu w decyzji o pozwoleniu na budowę.',
    ),
  ]),
  section('art:34/ust:4a', 'art:34', [
    p(
      'W przypadku sporządzenia projektu zagospodarowania działki lub terenu oraz projektu architektoniczno-budowlanego w postaci papierowej zatwierdzeniu podlegają po trzy egzemplarze tych projektów, z których jeden egzemplarz przeznaczony jest dla inwestora, jeden egzemplarz dla organu zatwierdzającego projekt oraz jeden egzemplarz dla właściwego organu nadzoru budowlanego.',
    ),
  ]),
  section('art:34/ust:4b', 'art:34', [
    p(
      'W przypadku sporządzenia projektu zagospodarowania działki lub terenu oraz projektu architektoniczno-budowlanego w postaci elektronicznej zatwierdzenie polega na opatrzeniu projektów kwalifikowanym podpisem elektronicznym, podpisem zaufanym, podpisem osobistym lub kwalifikowaną pieczęcią elektroniczną organu zatwierdzającego projekt. Zatwierdzony projekt przekazuje się inwestorowi.',
    ),
  ]),
  section('art:34/ust:5', 'art:34', [
    p(
      'Inwestor, spełniający warunki do uzyskania decyzji o pozwoleniu na budowę, może żądać wydania odrębnej decyzji o zatwierdzeniu projektu zagospodarowania działki lub terenu lub projektu architektoniczno-budowlanego poprzedzającej wydanie decyzji o pozwoleniu na budowę. Decyzja jest ważna przez czas w niej oznaczony, jednak nie dłużej niż rok.',
    ),
  ]),
  section('art:34/ust:5a', 'art:34', [
    p(
      'Wniosek o wydanie odrębnej decyzji o zatwierdzeniu projektu zagospodarowania działki lub terenu lub projektu architektoniczno-budowlanego składa się w:',
    ),
  ]),
  section('art:34/ust:5a/pkt:1', 'art:34/ust:5a', [p('postaci papierowej albo')]),
  section('art:34/ust:5a/pkt:2', 'art:34/ust:5a', [
    p('formie dokumentu elektronicznego za pośrednictwem portalu e-Budownictwo.'),
  ]),
  section('art:34/ust:5b', 'art:34', [
    p(
      'Minister właściwy do spraw budownictwa, planowania i zagospodarowania przestrzennego oraz mieszkalnictwa określi, w drodze rozporządzenia, wzór formularza wniosku o wydanie odrębnej decyzji o zatwierdzeniu projektu zagospodarowania działki lub terenu lub projektu architektoniczno-budowlanego, w tym w formie dokumentu elektronicznego w rozumieniu ustawy z dnia 17 lutego 2005 r. o informatyzacji działalności podmiotów realizujących zadania publiczne, mając na względzie konieczność zapewnienia przejrzystości danych zamieszczanych przy jego wypełnianiu.',
    ),
  ]),
  section('art:34/ust:5c', 'art:34', [
    p(
      'Formularz wniosku, o którym mowa w ust. 5a, w formie dokumentu elektronicznego Główny Inspektor Nadzoru Budowlanego udostępnia na portalu e-Budownictwo.',
    ),
  ]),
  section('art:34/ust:6', 'art:34', [
    p(
      'Minister właściwy do spraw budownictwa, planowania i zagospodarowania przestrzennego oraz mieszkalnictwa określi, w drodze rozporządzenia:',
    ),
  ]),
  section('art:34/ust:6/pkt:1', 'art:34/ust:6', [
    p(
      'szczegółowy zakres i formę projektu budowlanego, uwzględniając zawartość projektu budowlanego w celu zapewnienia czytelności danych;',
    ),
  ]),
  section('art:34/ust:6/pkt:2', 'art:34/ust:6', [
    p(
      'szczegółowe zasady ustalania geotechnicznych warunków posadawiania obiektów budowlanych, uwzględniając przydatność gruntu na potrzeby projektowanego obiektu i jego charakteru oraz zakwalifikowania go do odpowiedniej kategorii geotechnicznej.',
    ),
  ]),
  section('art:34/ust:7', 'art:34', [
    p(
      'Do decyzji o zatwierdzeniu projektu zagospodarowania działki lub terenu lub projektu architektoniczno-budowlanego, poprzedzonych decyzją o środowiskowych uwarunkowaniach, stosuje się przepisy art. 72 ust. 6 i 6a ustawy z dnia 3 października 2008 r. o udostępnianiu informacji o środowisku i jego ochronie, udziale społeczeństwa w ochronie środowiska oraz o ocenach oddziaływania na środowisko.',
    ),
  ]),
  section('art:34/ust:8', 'art:34', [
    p(
      'Do postępowań w sprawach wydania decyzji o zatwierdzeniu projektu zagospodarowania działki lub terenu lub projektu architektoniczno-budowlanego, poprzedzonych decyzją o środowiskowych uwarunkowaniach, stosuje się przepisy art. 86f ust. 6, art. 86g oraz art. 86h ustawy z dnia 3 października 2008 r. o udostępnianiu informacji o środowisku i jego ochronie, udziale społeczeństwa w ochronie środowiska oraz o ocenach oddziaływania na środowisko.',
    ),
  ]),
  section('art:35', 'rozdz:4', null),
  section('art:35/ust:1', 'art:35', [
    p(
      'Przed wydaniem decyzji o pozwoleniu na budowę lub odrębnej decyzji o zatwierdzeniu projektu zagospodarowania działki lub terenu oraz projektu architektoniczno-budowlanego organ administracji architektoniczno-budowlanej sprawdza:',
    ),
  ]),
  section('art:35/ust:1/pkt:1', 'art:35/ust:1', [
    p(
      'zgodność projektu zagospodarowania działki lub terenu oraz projektu architektoniczno-budowlanego z:',
    ),
  ]),
  section('art:35/ust:1/pkt:1/lit:a', 'art:35/ust:1/pkt:1', [
    p(
      'ustaleniami miejscowego planu zagospodarowania przestrzennego i innymi aktami prawa miejscowego albo decyzji o warunkach zabudowy i zagospodarowania terenu w przypadku braku miejscowego planu,',
    ),
  ]),
  section('art:35/ust:1/pkt:1/lit:b', 'art:35/ust:1/pkt:1', [
    p(
      'wymaganiami ochrony środowiska, w szczególności określonymi w decyzji o środowiskowych uwarunkowaniach, o której mowa w art. 71 ust. 1 ustawy z dnia 3 października 2008 r. o udostępnianiu informacji o środowisku i jego ochronie, udziale społeczeństwa w ochronie środowiska oraz o ocenach oddziaływania na środowisko,',
    ),
  ]),
  section('art:35/ust:1/pkt:1/lit:c', 'art:35/ust:1/pkt:1', [
    p('ustaleniami uchwały o ustaleniu lokalizacji inwestycji mieszkaniowej;'),
  ]),
  section('art:35/ust:1/pkt:1/lit:c', 'art:35/ust:1/pkt:1', [p(bold('(uchylona)'))], {
    status: repealedSection,
  }),
  section('art:35/ust:1/pkt:2', 'art:35/ust:1', [
    p(
      'zgodność projektu zagospodarowania działki lub terenu z przepisami, w tym techniczno-budowlanymi;',
    ),
  ]),
  section('art:35/ust:1/pkt:3', 'art:35/ust:1', [
    p(
      'kompletność projektu zagospodarowania działki lub terenu oraz projektu architektoniczno-budowlanego, w tym dołączenie:',
    ),
  ]),
  section('art:35/ust:1/pkt:3/lit:a', 'art:35/ust:1/pkt:3', [p('(uchylona)')], {
    status: repealedSection,
  }),
  section('art:35/ust:1/pkt:3/lit:b', 'art:35/ust:1/pkt:3', [p('(uchylona)')], {
    status: repealedSection,
  }),
  section('art:35/ust:1/pkt:3/lit:c', 'art:35/ust:1/pkt:3', [
    p(
      'kopii zaświadczenia, o którym mowa w art. 12 ust. 7, dotyczącego projektanta i projektanta sprawdzającego;',
    ),
  ]),
  section('art:35/ust:1/pkt:3/lit:d', 'art:35/ust:1/pkt:3', [p('(uchylona)')], {
    status: repealedSection,
  }),
  section('art:35/ust:1/pkt:3a', 'art:35/ust:1', [p('dołączenie:')]),
  section('art:35/ust:1/pkt:3a/lit:a', 'art:35/ust:1/pkt:3a', [
    p('wymaganych opinii, uzgodnień, pozwoleń i sprawdzeń,'),
  ]),
  section('art:35/ust:1/pkt:3a/lit:b', 'art:35/ust:1/pkt:3a', [
    p('oświadczeń, o których mowa w art. 33 ust. 2 pkt 9 i 10;'),
  ]),
  section('art:35/ust:1/pkt:4', 'art:35/ust:1', [
    p(
      'posiadanie przez projektanta i projektanta sprawdzającego odpowiednich uprawnień budowlanych na podstawie:',
    ),
  ]),
  section('art:35/ust:1/pkt:4/lit:a', 'art:35/ust:1/pkt:4', [
    p(
      'kopii dokumentów, o których mowa w art. 34 ust. 3d pkt 1 – w przypadku uprawnień niewpisanych do centralnego rejestru osób posiadających uprawnienia budowlane,',
    ),
  ]),
  section('art:35/ust:1/pkt:4/lit:b', 'art:35/ust:1/pkt:4', [
    p(
      'danych w centralnym rejestrze osób posiadających uprawnienia budowlane – w przypadku uprawnień wpisanych do tego rejestru;',
    ),
  ]),
  section('art:35/ust:1/pkt:4a', 'art:35/ust:1', [
    p(
      'przynależność projektanta i projektanta sprawdzającego do właściwej izby samorządu zawodowego na podstawie:',
    ),
  ]),
  section('art:35/ust:1/pkt:4a/lit:a', 'art:35/ust:1/pkt:4a', [
    p(
      'zaświadczenia, o którym mowa w art. 12 ust. 7 – w przypadku osób niewpisanych do centralnego rejestru osób posiadających uprawnienia budowlane,',
    ),
  ]),
  section('art:35/ust:1/pkt:4a/lit:b', 'art:35/ust:1/pkt:4a', [
    p(
      'danych w centralnym rejestrze osób posiadających uprawnienia budowlane – w przypadku osób wpisanych do tego rejestru.',
    ),
  ]),
  section('art:35/ust:1/pkt:5', 'art:35/ust:1', [p('(uchylony)')], { status: repealedSection }),
  section('art:35/ust:2', 'art:35', [p('(uchylony)')], { status: repealedSection }),
  section('art:35/ust:3', 'art:35', [
    p(
      'W razie stwierdzenia nieprawidłowości w zakresie określonym w ust. 1 organ administracji architektoniczno-budowlanej nakłada postanowieniem obowiązek usunięcia wskazanych nieprawidłowości, określając termin ich usunięcia.',
    ),
  ]),
  section('art:35/ust:3a', 'art:35', [
    p(
      'Do postępowania w sprawie wydania decyzji o pozwoleniu na budowę, poprzedzonej decyzją o środowiskowych uwarunkowaniach, stosuje się przepis art. 86f ust. 6 ustawy z dnia 3 października 2008 r. o udostępnianiu informacji o środowisku i jego ochronie, udziale społeczeństwa w ochronie środowiska oraz o ocenach oddziaływania na środowisko.',
    ),
  ]),
  section('art:35/ust:4', 'art:35', [
    p(
      'W razie spełnienia wymagań określonych w ust. 1 oraz w art. 32 ust. 4, organ administracji architektoniczno-budowlanej nie może odmówić wydania decyzji o pozwoleniu na budowę.',
    ),
  ]),
  section('art:35/ust:5', 'art:35', [
    p(
      'Organ administracji architektoniczno-budowlanej wydaje decyzję o odmowie zatwierdzenia projektu zagospodarowania działki lub terenu oraz projektu architektoniczno-budowlanego i wydania decyzji o pozwoleniu na budowę:',
    ),
  ]),
  section('art:35/ust:5/pkt:1', 'art:35/ust:5', [
    p('w przypadku niewykonania, w wyznaczonym terminie, postanowienia, o którym mowa w ust. 3;'),
  ]),
  section('art:35/ust:5/pkt:2', 'art:35/ust:5', [
    p('w przypadku wykonywania robót budowlanych przed uzyskaniem decyzji o pozwoleniu na budowę;'),
  ]),
  section('art:35/ust:5/pkt:3', 'art:35/ust:5', [
    p(
      'jeżeli na terenie, którego dotyczy projekt zagospodarowania działki lub terenu, znajduje się obiekt budowlany, w stosunku do którego wydano ostateczną decyzję o nakazie rozbiórki.',
    ),
  ]),
  section('art:35/ust:6', 'art:35', [
    p(
      'W przypadku gdy organ administracji architektoniczno-budowlanej nie wyda decyzji w sprawie pozwolenia na budowę:',
    ),
  ]),
  section('art:35/ust:6/pkt:1', 'art:35/ust:6', [
    p('w terminie 65 dni od dnia złożenia wniosku o wydanie takiej decyzji albo'),
  ]),
  section('art:35/ust:6/pkt:2', 'art:35/ust:6', [
    p(
      'w zakresie realizacji inwestycji kolejowej lub inwestycji w zakresie biogazowni rolniczej spełniającej warunki określone w art. 4 ust. 1 ustawy z dnia 13 lipca 2023 r. o ułatwieniach w przygotowaniu i realizacji inwestycji w zakresie biogazowni rolniczych, a także ich funkcjonowaniu  (Dz. U. poz. 1597), w terminie 45 dni od dnia złożenia wniosku o wydanie takiej decyzji,',
    ),
  ]),
  section('art:35/ust:6/pkt:3', 'art:35/ust:6', [
    p(
      'w zakresie realizacji inwestycji zlokalizowanych na terenach zamkniętych ustalonych decyzją Ministra Obrony Narodowej, służących bezpieczeństwu i obronności państwa, w terminie 30 dni od dnia złożenia wniosku o wydanie takiej decyzji',
    ),
  ]),
  section('art:35/ust:6/txt:1', 'art:35/ust:6', [
    p(
      '– organ wyższego stopnia wymierza temu organowi, w drodze postanowienia, na które przysługuje zażalenie, karę w wysokości 500 zł za każdy dzień zwłoki. Wpływy z kar stanowią dochód budżetu państwa.',
    ),
  ]),
  section('art:35/ust:6a', 'art:35', [
    p(
      'Przepisu ust. 6 nie stosuje się do pozwolenia na budowę wydawanego dla przedsięwzięcia podlegającego ocenie oddziaływania przedsięwzięcia na środowisko albo ocenie oddziaływania przedsięwzięcia na obszar Natura 2000.',
    ),
  ]),
  section('art:35/ust:6b', 'art:35', [
    p(
      'Przepisu ust. 1 pkt 1 lit. a nie stosuje się do tymczasowych obiektów budowlanych stanowiących urządzenia infrastruktury technicznej, służące do pomiaru wietrzności na terenach, dla których w planie miejscowym ustalono przeznaczenie umożliwiające realizację produkcji, górnictwa i wydobycia lub gospodarowania odpadami w rozumieniu przepisów wydanych na podstawie art. 16 ust. 2 ustawy z dnia 27 marca 2003 r. o planowaniu i zagospodarowaniu przestrzennym  (Dz. U. z 2023 r. poz. 977, z późn. zm.).',
    ),
  ]),
  section('art:35/ust:7', 'art:35', [
    p(
      'Karę uiszcza się w terminie 14 dni od dnia doręczenia postanowienia, o którym mowa w ust. 6. W przypadku nieuiszczenia kary, o której mowa w ust. 6, podlega ona ściągnięciu w trybie przepisów o postępowaniu egzekucyjnym w administracji.',
    ),
  ]),
  section('art:35/ust:8', 'art:35', [
    p(
      'Do terminu, o którym mowa w ust. 6, nie wlicza się terminów przewidzianych w przepisach prawa do dokonania określonych czynności, okresów zawieszenia postępowania oraz okresów opóźnień spowodowanych z winy strony, albo z przyczyn niezależnych od organu.',
    ),
  ]),
  section('art:35/ust:9', 'art:35', [
    p(
      'Do decyzji o pozwoleniu na budowę, poprzedzonej decyzją o środowiskowych uwarunkowaniach, stosuje się przepisy art. 72 ust. 6 i 6a ustawy z dnia 3 października 2008 r. o udostępnianiu informacji o środowisku i jego ochronie, udziale społeczeństwa w ochronie środowiska oraz o ocenach oddziaływania na środowisko.',
    ),
  ]),
  section('art:37', 'rozdz:4', null),
  section('art:37/ust:1', 'art:37', [
    p(
      'Decyzja o pozwoleniu na budowę wygasa, jeżeli budowa nie została rozpoczęta przed upływem 3 lat od dnia, w którym decyzja ta stała się ostateczna lub budowa została przerwana na czas dłuższy niż 3 lata.',
    ),
  ]),
  section('art:37/ust:2', 'art:37', [p('W przypadku:')]),
  section('art:37/ust:2/pkt:1', 'art:37/ust:2', [p('określonym w ust. 1 albo')]),
  section('art:37/ust:2/pkt:2', 'art:37/ust:2', [
    p('stwierdzenia nieważności albo uchylenia decyzji o pozwoleniu na budowę'),
  ]),
  section('art:37/ust:2/txt:1', 'art:37/ust:2', [
    p(
      '– rozpoczęcie albo wznowienie budowy może nastąpić po wydaniu decyzji o pozwoleniu na budowę, o której mowa w art. 28 ust. 1. Decyzję o pozwoleniu na budowę wydaje się również w przypadku zakończenia robót budowlanych.',
    ),
  ]),
  section('art:37/ust:3', 'art:37', [
    p(
      'W przypadku, o którym mowa w art. 36a ust. 2, wznowienie budowy może nastąpić po wydaniu decyzji o pozwoleniu na wznowienie robót budowlanych, o której mowa w art. 51 ust. 4.',
    ),
  ]),
  section('rozdz:5', null, null, { title: 'Rozpoczęcie i prowadzenie robót budowlanych' }),
  section('art:41', 'rozdz:5', null),
  section('art:41/ust:1', 'art:41', [
    p('Rozpoczęcie budowy następuje z chwilą podjęcia prac przygotowawczych na terenie budowy.'),
  ]),
  section('art:41/ust:2', 'art:41', [p('Pracami przygotowawczymi są:')]),
  section('art:41/ust:2/pkt:1', 'art:41/ust:2', [p('wytyczenie geodezyjne obiektów w terenie;')]),
  section('art:41/ust:2/pkt:2', 'art:41/ust:2', [p('wykonanie niwelacji terenu;')]),
  section('art:41/ust:2/pkt:3', 'art:41/ust:2', [
    p('zagospodarowanie terenu budowy wraz z budową tymczasowych obiektów;'),
  ]),
  section('art:41/ust:2/pkt:4', 'art:41/ust:2', [
    p('wykonanie przyłączy do sieci infrastruktury technicznej na potrzeby budowy.'),
  ]),
  section('art:41/ust:3', 'art:41', [
    p(
      'Prace przygotowawcze mogą być wykonywane tylko na terenie objętym pozwoleniem na budowę lub zgłoszeniem.',
    ),
  ]),
  section('art:41/ust:4', 'art:41', [
    p(
      'Inwestor jest obowiązany zawiadomić organ nadzoru budowlanego oraz projektanta sprawującego nadzór nad zgodnością realizacji budowy z projektem o zamierzonym terminie rozpoczęcia robót budowlanych, dla których wymagane jest uzyskanie decyzji o pozwoleniu na budowę, dokonanie zgłoszenia budowy, o której mowa w art. 29 ust. 1 pkt 1-4, lub dokonanie zgłoszenia instalowania, o którym mowa w art. 29 ust. 3 pkt 3 lit. d.',
    ),
  ]),
  section('art:41/ust:4a', 'art:41', [
    p(
      'Do zawiadomienia organu nadzoru budowlanego o zamierzonym terminie rozpoczęcia robót budowlanych inwestor dołącza:',
    ),
  ]),
  section('art:41/ust:4a/pkt:1', 'art:41/ust:4a', [
    p('informację wskazującą imiona i nazwiska osób, które będą sprawować funkcję:'),
  ]),
  section('art:41/ust:4a/pkt:1/lit:a', 'art:41/ust:4a/pkt:1', [
    p(
      'kierownika budowy – w przypadku robót budowlanych wymagających ustanowienia kierownika budowy,',
    ),
  ]),
  section('art:41/ust:4a/pkt:1/lit:b', 'art:41/ust:4a/pkt:1', [
    p('inspektora nadzoru inwestorskiego – jeżeli został on ustanowiony'),
  ]),
  section('art:41/ust:4a/pkt:1/txt:1', 'art:41/ust:4a/pkt:1', [
    p(
      '– oraz w odniesieniu do tych osób dołącza kopie zaświadczeń, o których mowa w art. 12 ust. 7, wraz z kopiami decyzji o nadaniu uprawnień budowlanych w odpowiedniej specjalności;',
    ),
  ]),
  section('art:41/ust:4a/pkt:2', 'art:41/ust:4a', [
    p(
      'oświadczenie lub kopię oświadczenia projektanta i projektanta sprawdzającego o sporządzeniu projektu technicznego, dotyczącego zamierzenia budowlanego zgodnie z obowiązującymi przepisami, zasadami wiedzy technicznej, projektem zagospodarowania działki lub terenu oraz projektem architektoniczno-budowlanym oraz rozstrzygnięciami dotyczącymi zamierzenia budowlanego.',
    ),
  ]),
  section('art:41/ust:4aa', 'art:41', [p('Wymogu dołączenia kopii:')]),
  section('art:41/ust:4aa/pkt:1', 'art:41/ust:4aa', [
    p(
      'zaświadczeń, o którym mowa w ust. 4a pkt 1 – nie stosuje się do osób wpisanych do centralnego rejestru osób posiadających uprawnienia budowlane;',
    ),
  ]),
  section('art:41/ust:4aa/pkt:2', 'art:41/ust:4aa', [
    p(
      'uprawnień budowlanych w odpowiedniej specjalności, o którym mowa w ust. 4a pkt 1 – nie stosuje się do uprawnień budowlanych wpisanych do centralnego rejestru osób posiadających uprawnienia budowlane.',
    ),
  ]),
  section('art:41/ust:4b', 'art:41', [
    p(
      'Zawiadomienia organu nadzoru budowlanego o zamierzonym terminie rozpoczęcia robót budowlanych dokonuje się w:',
    ),
  ]),
  section('art:41/ust:4b/pkt:1', 'art:41/ust:4b', [p('postaci papierowej albo')]),
  section('art:41/ust:4b/pkt:2', 'art:41/ust:4b', [
    p('formie dokumentu elektronicznego za pośrednictwem portalu e-Budownictwo.'),
  ]),
  section('art:41/ust:4c', 'art:41', [
    p(
      'Minister właściwy do spraw budownictwa, planowania i zagospodarowania przestrzennego oraz mieszkalnictwa określi, w drodze rozporządzenia, wzór formularza zawiadomienia o zamierzonym terminie rozpoczęcia robót budowlanych, w tym w formie dokumentu elektronicznego w rozumieniu ustawy z dnia 17 lutego 2005 r. o informatyzacji działalności podmiotów realizujących zadania publiczne, mając na względzie konieczność zapewnienia przejrzystości danych zamieszczanych przy jego wypełnianiu.',
    ),
  ]),
  section('art:41/ust:4d', 'art:41', [
    p(
      'Formularz zawiadomienia, o którym mowa w ust. 4b, w formie dokumentu elektronicznego Główny Inspektor Nadzoru Budowlanego udostępnia na portalu e-Budownictwo.',
    ),
  ]),
  section('art:41/ust:5', 'art:41', [
    p(
      'Rozpoczęcie dostaw energii, wody, ciepła lub gazu na potrzeby budowy może nastąpić jedynie po okazaniu wymaganego pozwolenia na budowę lub zgłoszenia.',
    ),
  ]),
  section('art:45', 'rozdz:5', [
    p(
      'W przypadku robót budowlanych wymagających ustanowienia kierownika budowy prowadzi się dziennik budowy zgodnie z przepisami rozdziału 5a.',
    ),
  ]),
  section('rozdz:5a', null, null, { title: 'Dziennik budowy' }),
  section('art:47a', 'rozdz:5a', null),
  section('art:47a/ust:1', 'art:47a', [
    p('Dziennik budowy stanowi urzędowy dokument przeznaczony do rejestrowania:'),
  ]),
  section('art:47a/ust:1/pkt:1', 'art:47a/ust:1', [p('przebiegu robót budowlanych oraz')]),
  section('art:47a/ust:1/pkt:2', 'art:47a/ust:1', [
    p(
      'zdarzeń i okoliczności zachodzących w toku wykonywania robót budowlanych, mających znaczenie przy ocenie technicznej prawidłowości wykonywania tych robót.',
    ),
  ]),
  section('art:47a/ust:2', 'art:47a', [
    p('Rejestrowanie, o którym mowa w ust. 1, odbywa się w formie wpisów.'),
  ]),
  section('rozdz:5c', null, null, { title: 'Zakończenie budowy' }),
  section('art:54', 'rozdz:5c', null),
  section('art:54/ust:1', 'art:54', [
    p(
      'Do użytkowania obiektu budowlanego, na budowę którego wymagana jest decyzja o pozwoleniu na budowę albo zgłoszenie budowy, o której mowa w art. 29 ust. 1 pkt 1-2, można przystąpić, z zastrzeżeniem art. 55 i art. 57, po zawiadomieniu organu nadzoru budowlanego o zakończeniu budowy, jeżeli organ ten, w terminie 14 dni od dnia doręczenia zawiadomienia, nie zgłosi sprzeciwu w drodze decyzji. Przepis art. 30 ust. 6a stosuje się.',
    ),
  ]),
  section('art:54/ust:2', 'art:54', [
    p(
      'Organ nadzoru budowlanego może z urzędu przed upływem terminu, o którym mowa w ust. 1, wydać zaświadczenie o braku podstaw do wniesienia sprzeciwu. Wydanie zaświadczenia wyłącza możliwość wniesienia sprzeciwu, o którym mowa w ust. 1, oraz uprawnia inwestora do rozpoczęcia użytkowania obiektu, o którym mowa w ust. 1.',
    ),
  ]),
  section('rozdz:6', null, null, { title: 'Utrzymanie obiektów budowlanych' }),
  section('art:62', 'rozdz:6', null),
  section('art:62/ust:1', 'art:62', [
    p(
      'Obiekty budowlane powinny być w czasie ich użytkowania poddawane przez właściciela lub zarządcę kontroli:',
    ),
  ]),
  section('art:62/ust:1/pkt:1', 'art:62/ust:1', [
    p('okresowej, co najmniej raz w roku, polegającej na sprawdzeniu stanu technicznego:'),
  ]),
  section('art:62/ust:1/pkt:1/lit:a', 'art:62/ust:1/pkt:1', [
    p(
      'elementów budynku, budowli i instalacji narażonych na szkodliwe wpływy atmosferyczne i niszczące działania czynników występujących podczas użytkowania obiektu,',
    ),
  ]),
  section('art:62/ust:1/pkt:1/lit:b', 'art:62/ust:1/pkt:1', [
    p('instalacji i urządzeń służących ochronie środowiska,'),
  ]),
  section('art:62/ust:1/pkt:1/lit:c', 'art:62/ust:1/pkt:1', [
    p('instalacji gazowych oraz przewodów kominowych (dymowych, spalinowych i wentylacyjnych);'),
  ]),
  section('art:62/ust:1/pkt:2', 'art:62/ust:1', [
    p(
      'okresowej, co najmniej raz na 5 lat, polegającej na sprawdzeniu stanu technicznego i przydatności do użytkowania obiektu budowlanego, estetyki obiektu budowlanego oraz jego otoczenia; kontrolą tą powinno być objęte również badanie instalacji elektrycznej i piorunochronnej w zakresie stanu sprawności połączeń, osprzętu, zabezpieczeń i środków ochrony od porażeń, oporności izolacji przewodów oraz uziemień instalacji i aparatów;',
    ),
  ]),
  section('art:62/ust:1/pkt:3', 'art:62/ust:1', [
    p(
      'okresowej w zakresie, o którym mowa w pkt 1, co najmniej dwa razy w roku, w terminach do 31 maja oraz do 30 listopada, w przypadku budynków o powierzchni zabudowy przekraczającej 2000 m',
      sup('2'),
      ' oraz innych obiektów budowlanych o powierzchni dachu przekraczającej 1000 m',
      sup('2'),
      ';',
    ),
  ]),
  section('art:62/ust:1/pkt:4', 'art:62/ust:1', [
    p(
      'bezpiecznego użytkowania obiektu każdorazowo w przypadku wystąpienia okoliczności, o których mowa w art. 61 pkt 2;',
    ),
  ]),
  section('art:62/ust:1/pkt:4a', 'art:62/ust:1', [
    p(
      'w przypadku zgłoszenia przez osoby zamieszkujące lokal mieszkalny znajdujący się w obiekcie budowlanym o dokonaniu nieuzasadnionych względami technicznymi lub użytkowymi ingerencji lub naruszeń, powodujących, że nie są spełnione warunki określone w art. 5 ust. 2.',
    ),
  ]),
  section('art:62/ust:1/pkt:5', 'art:62/ust:1', [p('(uchylony)')], { status: repealedSection }),
  section('art:62/ust:1/pkt:6', 'art:62/ust:1', [p('(uchylony)')], { status: repealedSection }),
  section('art:62/ust:1a', 'art:62', [
    p(
      'W trakcie kontroli, o której mowa w ust. 1, należy dokonać sprawdzenia wykonania zaleceń z poprzedniej kontroli.',
    ),
  ]),
  section('art:62/ust:1b', 'art:62', [p('(uchylony)')], { status: repealedSection }),
  section('art:62/ust:2', 'art:62', [
    p(
      'Obowiązek kontroli, o której mowa w ust. 1 pkt 1 lit. a, nie obejmuje właścicieli i zarządców:',
    ),
  ]),
  section('art:62/ust:2/pkt:1', 'art:62/ust:2', [p('budynków mieszkalnych jednorodzinnych;')]),
  section('art:62/ust:2/pkt:2', 'art:62/ust:2', [p('obiektów budowlanych:')]),
  section('art:62/ust:2/pkt:2/lit:a', 'art:62/ust:2/pkt:2', [
    p('budownictwa zagrodowego i letniskowego,'),
  ]),
  section('art:62/ust:2/pkt:2/lit:b', 'art:62/ust:2/pkt:2', [
    p('wymienionych w art. 29 ust. 1 i 2, z wyłączeniem sieci gazowych.'),
  ]),
  section('art:62/ust:2a', 'art:62', [
    p(
      'Kontrolę, o której mowa w ust. 1 pkt 4a, właściciel lub zarządca jest zobowiązany przeprowadzić w terminie 3 dni od otrzymania zgłoszenia.',
    ),
  ]),
  section('art:62/ust:3', 'art:62', [
    p(
      'Organ nadzoru budowlanego – w razie stwierdzenia nieodpowiedniego stanu technicznego obiektu budowlanego lub jego części, mogącego spowodować zagrożenie: życia lub zdrowia ludzi, bezpieczeństwa mienia bądź środowiska – nakazuje przeprowadzenie kontroli, o której mowa w ust. 1, a także może żądać przedstawienia ekspertyzy stanu technicznego obiektu lub jego części.',
    ),
  ]),
  section('art:62/ust:4', 'art:62', [
    p(
      'Kontrole, o których mowa w ust. 1, z zastrzeżeniem ust. 5-6a, przeprowadzają osoby posiadające uprawnienia budowlane w odpowiedniej specjalności.',
    ),
  ]),
  section('art:62/ust:5', 'art:62', [
    p(
      'Kontrole stanu technicznego instalacji elektrycznych, piorunochronnych i gazowych, o których mowa w ust. 1 pkt 1 lit. c i pkt 2, mogą przeprowadzać osoby posiadające kwalifikacje wymagane przy wykonywaniu dozoru nad eksploatacją urządzeń, instalacji oraz sieci energetycznych i gazowych.',
    ),
  ]),
  section('art:62/ust:6', 'art:62', [
    p(
      'Kontrolę stanu technicznego przewodów kominowych, o której mowa w ust. 1 pkt 1 lit. c, powinny przeprowadzać:',
    ),
  ]),
  section('art:62/ust:6/pkt:1', 'art:62/ust:6', [
    p(
      'osoby posiadające kwalifikacje mistrza w rzemiośle kominiarskim – w odniesieniu do przewodów dymowych oraz grawitacyjnych przewodów spalinowych i wentylacyjnych;',
    ),
  ]),
  section('art:62/ust:6/pkt:2', 'art:62/ust:6', [
    p(
      'osoby posiadające uprawnienia budowlane odpowiedniej specjalności – w odniesieniu do przewodów kominowych, o których mowa w pkt 1, oraz do kominów przemysłowych, kominów wolno stojących oraz kominów lub przewodów kominowych, w których ciąg kominowy jest wymuszony pracą urządzeń mechanicznych.',
    ),
  ]),
  section('art:62/ust:6a', 'art:62', [
    p(
      'Kontrolę stanu technicznego i stanu bezpieczeństwa budowli piętrzących mogą przeprowadzać także upoważnieni pracownicy państwowej służby do spraw bezpieczeństwa budowli piętrzących.',
    ),
  ]),
  section('art:62/ust:7', 'art:62', [
    p(
      'Szczegółowy zakres kontroli niektórych budowli oraz obowiązek przeprowadzania ich częściej, niż zostało to ustalone w ust. 1, może być określony w rozporządzeniu, o którym mowa w art. 7 ust. 3 pkt 2.',
    ),
  ]),
  section('rozdz:8', null, null, {
    title: 'Organy administracji architektoniczno-budowlanej i nadzoru budowlanego',
  }),
  section('art:82', 'rozdz:8', null),
  section('art:82/ust:1', 'art:82', [
    p(
      'Do właściwości organów administracji architektoniczno-budowlanej należą sprawy określone w ustawie i niezastrzeżone do właściwości innych organów.',
    ),
  ]),
  section('art:82/ust:2', 'art:82', [
    p(
      'Organem administracji architektoniczno-budowlanej pierwszej instancji, z zastrzeżeniem ust. 3 i 4, jest starosta.',
    ),
  ]),
  section('art:82/ust:3', 'art:82', [
    p(
      'Wojewoda jest organem administracji architektoniczno-budowlanej wyższego stopnia w stosunku do starosty oraz organem pierwszej instancji w sprawach obiektów i robót budowlanych:',
    ),
  ]),
  section('art:82/ust:3/pkt:1', 'art:82/ust:3', [
    p(
      'usytuowanych na terenie pasa technicznego, portów i przystani morskich, morskich wód wewnętrznych, morza terytorialnego i wyłącznej strefy ekonomicznej, a także na innych terenach przeznaczonych do utrzymania ruchu i transportu morskiego;',
    ),
  ]),
  section('art:82/ust:3/pkt:2', 'art:82/ust:3', [
    p(
      'hydrotechnicznych piętrzących, upustowych, regulacyjnych oraz kanałów i innych obiektów służących kształtowaniu zasobów wodnych i korzystaniu z nich, wraz z obiektami towarzyszącymi, z wyłączeniem urządzeń melioracji wodnych;',
    ),
  ]),
  section('art:82/ust:3/pkt:3', 'art:82/ust:3', [
    p(
      'dróg publicznych krajowych i wojewódzkich wraz z obiektami i urządzeniami służącymi do utrzymania tych dróg i transportu drogowego oraz sytuowanymi w granicach pasa drogowego sieciami uzbrojenia terenu – niezwiązanymi z użytkowaniem drogi, a w odniesieniu do dróg ekspresowych i autostrad – wraz z obiektami i urządzeniami obsługi podróżnych, pojazdów i przesyłek;',
    ),
  ]),
  section('art:82/ust:3/pkt:3a', 'art:82/ust:3', [p('usytuowanych na obszarze kolejowym;')]),
  section('art:82/ust:3/pkt:3aa', 'art:82/ust:3', [
    p(
      'dróg kolejowych wraz z infrastrukturą kolejową, obiektami, urządzeniami, służącymi do utrzymania tej infrastruktury i transportu kolejowego oraz sieciami uzbrojenia terenu – także niezwiązanymi z użytkowaniem drogi kolejowej, jeżeli konieczność ich budowy lub przebudowy wynika z budowy lub przebudowy drogi kolejowej;',
    ),
  ]),
  section('art:82/ust:3/pkt:4', 'art:82/ust:3', [
    p('lotnisk cywilnych wraz z obiektami i urządzeniami towarzyszącymi;'),
  ]),
  section('art:82/ust:3/pkt:5', 'art:82/ust:3', [p('usytuowanych na terenach zamkniętych;')]),
  section('art:82/ust:3/pkt:5a', 'art:82/ust:3', [
    p(
      'dotyczących strategicznych inwestycji w zakresie sieci przesyłowych, o których mowa w ustawie z dnia 24 lipca 2015 r. o przygotowaniu i realizacji strategicznych inwestycji w zakresie sieci przesyłowych  (Dz. U. z 2023 r. poz. 1680, 1688 i 2029);',
    ),
  ]),
  section('art:82/ust:3/pkt:5b', 'art:82/ust:3', [
    p(
      'elektrowni wiatrowych, w rozumieniu art. 2 pkt 1 ustawy z dnia 20 maja 2016 r. o inwestycjach w zakresie elektrowni wiatrowych;',
    ),
  ]),
  section('art:82/ust:3/pkt:5c', 'art:82/ust:3', [p('inwestycji KZN.')]),
  section('art:82/ust:3/pkt:6', 'art:82/ust:3', [p('(uchylony)')], { status: repealedSection }),
  section('art:82/ust:4', 'art:82', [
    p(
      'Rada Ministrów może określić, w drodze rozporządzenia, także inne niż wymienione w ust. 3 obiekty i roboty budowlane, w sprawach których organem pierwszej instancji jest wojewoda.',
    ),
  ]),
]

// EXTERNAL: Warunki techniczne, Dz.U. 2022 poz. 1225 (t.j.), https://eli.gov.pl/api/acts/DU/2022/1225/text.html; the full text of each paragraph the seeded questions use, with spaced hyphens replaced by en dashes.
export const technicalConditionsSections: ReadonlyArray<SeedSection> = [
  section('dz:ii', null, null, { title: 'Zabudowa i zagospodarowanie działki budowlanej' }),
  section('dz:ii/rozdz:1', 'dz:ii', null, { title: 'Usytuowanie budynku' }),
  section('par:12', 'dz:ii/rozdz:1', null),
  section('par:12/ust:1', 'par:12', [
    p(
      'Jeżeli z przepisów § 13, 19, 23, 36, 40, 60 i 271-273 lub przepisów odrębnych określających dopuszczalne odległości niektórych budowli od budynków nie wynikają inne wymagania, budynek na działce budowlanej należy sytuować w odległości od granicy tej działki w odległości nie mniejszej niż:',
    ),
  ]),
  section('par:12/ust:1/pkt:1', 'par:12/ust:1', [
    p('4 m – w przypadku budynku zwróconego ścianą z oknami lub drzwiami w stronę tej granicy;'),
  ]),
  section('par:12/ust:1/pkt:2', 'par:12/ust:1', [
    p('3 m – w przypadku budynku zwróconego ścianą bez okien i drzwi w stronę tej granicy.'),
  ]),
  section('par:12/ust:2', 'par:12', [
    p(
      'Sytuowanie budynku w przypadku, o którym mowa w ust. 1 pkt 2, dopuszcza się w odległości 1,5 m od granicy lub bezpośrednio przy tej granicy, jeżeli plan miejscowy przewiduje taką możliwość.',
    ),
  ]),
  section('par:12/ust:3', 'par:12', [
    p(
      'Dopuszcza się, uwzględniając przepisy odrębne oraz przepisy § 13, 19, 23, 36, 40, 60 i 271-273, sytuowanie budynku bezpośrednio przy granicy działki budowlanej, jeżeli będzie on przylegał swoją ścianą do ściany budynku istniejącego na sąsiedniej działce oraz jego wysokość będzie zgodna z obowiązującym na danym terenie planem miejscowym lub decyzją o warunkach zabudowy i zagospodarowania terenu.',
    ),
  ]),
  section('par:12/ust:4', 'par:12', [
    p(
      'W zabudowie jednorodzinnej i zagrodowej, uwzględniając przepisy odrębne oraz przepisy § 13, 19, 23, 36, 40, 60 i 271-273, dopuszcza się:',
    ),
  ]),
  section('par:12/ust:4/pkt:1', 'par:12/ust:4', [
    p(
      'budowę budynku ścianą bez okien i drzwi bezpośrednio przy granicy działki budowlanej lub w odległości mniejszej niż określona w ust. 1 pkt 2, lecz nie mniejszej niż 1,5 m, na działce budowlanej o szerokości 16 m lub mniejszej;',
    ),
  ]),
  section('par:12/ust:4/pkt:2', 'par:12/ust:4', [
    p(
      'nadbudowę budynku istniejącego, usytuowanego w odległości mniejszej niż określona w ust. 1 od granicy tej działki budowlanej, o nie więcej niż jedną kondygnację, przy czym w nadbudowanej ścianie, zlokalizowanej w odległości mniejszej niż 4 m od granicy, nie może być okien i drzwi;',
    ),
  ]),
  section('par:12/ust:4/pkt:3', 'par:12/ust:4', [
    p(
      'budowę budynku gospodarczego lub garażu o długości nie większej niż 6,5 m i wysokości nie większej niż 3 m bezpośrednio przy granicy działki budowlanej lub w odległości nie mniejszej niż 1,5 m ścianą bez okien i drzwi.',
    ),
  ]),
  section('par:12/ust:5', 'par:12', [
    p(
      'Usytuowanie budynku na działce budowlanej w sposób, o którym mowa w ust. 2-4, powoduje objęcie sąsiedniej działki obszarem oddziaływania obiektu w rozumieniu art. 3 pkt 20 ustawy z dnia 7 lipca 1994 r. – Prawo budowlane.',
    ),
  ]),
  section('par:12/ust:6', 'par:12', [
    p('Odległość od granicy działki budowlanej nie może być mniejsza niż:'),
  ]),
  section('par:12/ust:6/pkt:1', 'par:12/ust:6', [
    p(
      '1,5 m do okapu lub gzymsu zwróconego w stronę tej granicy, a także do balkonu, daszku nad wejściem, galerii, tarasu, schodów zewnętrznych, rampy lub pochylni – z wyjątkiem pochylni przeznaczonych dla osób niepełnosprawnych;',
    ),
  ]),
  section('par:12/ust:6/pkt:2', 'par:12/ust:6', [
    p('4 m do okna umieszczonego w dachu zwróconego w stronę tej granicy.'),
  ]),
  section('par:12/ust:7', 'par:12', [
    p(
      'W przypadkach, o których mowa w ust. 2 i 4, dopuszcza się zmniejszenie odległości okapu zwróconego w stronę granicy działki budowlanej do 1 m.',
    ),
  ]),
  section('par:12/ust:8', 'par:12', [
    p(
      'Budynek inwentarski lub budynek gospodarczy, uwzględniając przepisy odrębne oraz zawarte w § 13, 60 i 271-273, nie może być sytuowany ścianą z oknami lub drzwiami w odległości mniejszej niż 8 m od ściany istniejącego na sąsiedniej działce budowlanej budynku mieszkalnego, budynku zamieszkania zbiorowego lub budynku użyteczności publicznej, lub takiego, dla którego istnieje ostateczna decyzja o pozwoleniu na budowę, z zastrzeżeniem ust. 4 pkt 3.',
    ),
  ]),
  section('par:12/ust:9', 'par:12', [
    p(
      'Odległości podziemnej części budynku, a także budowli podziemnej spełniającej funkcje użytkowe budynku, znajdujących się całkowicie poniżej poziomu otaczającego terenu, od granicy działki budowlanej nie ustala się.',
    ),
  ]),
  section('par:12/ust:10', 'par:12', [
    p(
      'Zachowanie odległości, o których mowa w ust. 1-9, nie jest wymagane w przypadku, gdy sąsiednia działka jest działką drogową.',
    ),
  ]),
  section('dz:iii', null, null, { title: 'Budynki i pomieszczenia' }),
  section('dz:iii/rozdz:2', 'dz:iii', null, { title: 'Oświetlenie i nasłonecznienie' }),
  section('par:57', 'dz:iii/rozdz:2', null),
  section('par:57/ust:1', 'par:57', [
    p(
      'Pomieszczenie przeznaczone na pobyt ludzi powinno mieć zapewnione oświetlenie dzienne, dostosowane do jego przeznaczenia, kształtu i wielkości, z uwzględnieniem warunków określonych w § 13 oraz w ogólnych przepisach bezpieczeństwa i higieny pracy.',
    ),
  ]),
  section('par:57/ust:2', 'par:57', [
    p(
      'W pomieszczeniu przeznaczonym na pobyt ludzi stosunek powierzchni okien, liczonej w świetle ościeżnic, do powierzchni podłogi powinien wynosić co najmniej 1:8, natomiast w innym pomieszczeniu, w którym oświetlenie dzienne jest wymagane ze względów na przeznaczenie – co najmniej 1:12.',
    ),
  ]),
  section('dz:iii/rozdz:3', 'dz:iii', null, { title: 'Wejścia do budynków i mieszkań' }),
  section('par:62', 'dz:iii/rozdz:3', null),
  section('par:62/ust:1', 'par:62', [
    p(
      'Drzwi wejściowe do budynku i ogólnodostępnych pomieszczeń użytkowych oraz do mieszkań powinny mieć w świetle ościeżnicy co najmniej: szerokość 0,9 m i wysokość 2 m. W przypadku zastosowania drzwi zewnętrznych dwuskrzydłowych szerokość skrzydła głównego nie może być mniejsza niż 0,9 m.',
    ),
  ]),
  section('par:62/ust:2', 'par:62', [
    p(
      'W wejściach do budynku i ogólnodostępnych pomieszczeń użytkowych mogą być zastosowane drzwi obrotowe lub wahadłowe, pod warunkiem usytuowania przy nich drzwi rozwieranych lub rozsuwanych, przystosowanych do ruchu osób niepełnosprawnych, oraz spełnienia wymagań § 240.',
    ),
  ]),
  section('par:62/ust:3', 'par:62', [
    p(
      'W drzwiach, o których mowa w ust. 1, oraz w drzwiach do mieszkań i pomieszczeń mieszkalnych w budynku zamieszkania zbiorowego wysokość progów nie może przekraczać 0,02 m.',
    ),
  ]),
  section('dz:iii/rozdz:4', 'dz:iii', null, { title: 'Schody i pochylnie' }),
  section('par:68', 'dz:iii/rozdz:4', null),
  section('par:68/ust:1', 'par:68', [
    p('Graniczne wymiary schodów stałych w budynkach o różnym przeznaczeniu określa tabela:'),
    tableOf(
      [
        th(['Przeznaczenie budynków'], { rowspan: 2 }),
        th(['Minimalna szerokość użytkowa (m)'], { colspan: 2 }),
        th(['Maksymalna wysokość stopni (m)'], { rowspan: 2 }),
      ],
      [th(['biegu']), th(['spocznika'])],
      [th(['1']), th(['2']), th(['3']), th(['4'])],
      [
        td([
          'Budynki mieszkalne jednorodzinne i w zabudowie zagrodowej oraz mieszkania dwupoziomowe',
        ]),
        td(['0,8']),
        td(['0,8']),
        td(['0,19']),
      ],
      [
        td([
          'Budynki mieszkalne wielorodzinne, budynki zamieszkania zbiorowego',
          sup('*)'),
          ' oraz budynki użyteczności publicznej',
          sup('*)'),
          ', z wyłączeniem budynków ',
          italic('zakładów opieki zdrowotnej'),
          sup('5)'),
          ', a także budynki produkcyjne',
          sup('*)'),
          ', magazynowo-składowe oraz usługowe, w których zatrudnia się ponad 10 osób',
        ]),
        td(['1,2']),
        td(['1,5']),
        td(['0,175']),
      ],
      [td(['Przedszkola i żłobki']), td(['1,2']), td(['1,3']), td(['0,15'])],
      [td(['Budynki opieki zdrowotnej', sup('*)')]), td(['1,4']), td(['1,5']), td(['0,15'])],
      [
        td([
          'Garaże wbudowane i wolno stojące (wielostanowiskowe) oraz budynki usługowe, w których zatrudnia się do 10 osób',
        ]),
        td(['0,9']),
        td(['0,9']),
        td(['0,19']),
      ],
      [
        td([
          'We wszystkich budynkach niezależnie od ich przeznaczenia schody do kondygnacji podziemnej, pomieszczeń technicznych i poddaszy nieużytkowych',
        ]),
        td(['0,8']),
        td(['0,8']),
        td(['0,2']),
      ],
    ),
    p(
      sup('*)'),
      ' W przypadku tych budynków szerokość użytkową biegu schodowego i spocznika należy przyjmować z uwzględnieniem wymagań określonych w ust. 2.',
    ),
  ]),
  section('par:68/ust:2', 'par:68', [
    p(
      'W budynkach użyteczności publicznej oraz budynkach produkcyjnych łączną szerokość użytkową biegów oraz łączną szerokość użytkową spoczników w klatkach schodowych, stanowiących drogę ewakuacyjną, należy obliczać proporcjonalnie do liczby osób mogących przebywać równocześnie na kondygnacji, na której przewiduje się obecność największej ich liczby, przyjmując co najmniej 0,6 m szerokości na 100 osób, lecz nie mniej niż określono to w ust. 1.',
    ),
  ]),
  section('par:68/ust:3', 'par:68', [
    p(
      'Szerokość użytkowa schodów zewnętrznych do budynku powinna wynosić co najmniej 1,2 m, przy czym nie może być mniejsza niż szerokość użytkowa biegu schodowego w budynku, przyjęta zgodnie z wymaganiami określonymi w ust. 1 i 2.',
    ),
  ]),
  section('par:68/ust:4', 'par:68', [
    p(
      'Szerokość użytkową schodów stałych mierzy się między wewnętrznymi krawędziami poręczy, a w przypadku balustrady jednostronnej – między wykończoną powierzchnią ściany a wewnętrzną krawędzią poręczy tej balustrady. Szerokości te nie mogą być ograniczane przez zainstalowane urządzenia oraz elementy budynku.',
    ),
  ]),
  section('dz:iii/rozdz:5', 'dz:iii', null, { title: 'Pomieszczenia przeznaczone na pobyt ludzi' }),
  section('par:72', 'dz:iii/rozdz:5', null),
  section('par:72/ust:1', 'par:72', [
    p(
      'Wysokość pomieszczeń przeznaczonych na pobyt ludzi powinna odpowiadać wymaganiom określonym w poniższej tabeli, jeżeli przepisy odrębne, w tym dotyczące pomieszczeń pracy i pomieszczeń służby zdrowia, nie określają innych wymagań:',
    ),
    tableOf(
      [th(['Rodzaj pomieszczenia (sposób użytkowania)']), th(['Minimalna wysokość w świetle (m)'])],
      [th(['1']), th(['2'])],
      [
        td([
          'Pokoje w budynkach mieszkalnych oraz sypialnie 1-4-osobowe w budynkach zamieszkania zbiorowego',
        ]),
        td(['2,5*)']),
      ],
      [
        td([
          'Pokoje na poddaszu w budynkach jednorodzinnych i mieszkalnych zagrodowych oraz pomieszczenia w budynkach rekreacji indywidualnej',
        ]),
        td(['2,2*)']),
      ],
      [
        td([
          'Pomieszczenia do pracy',
          sup('**)'),
          ', nauki i innych celów, w których nie występują czynniki uciążliwe lub szkodliwe dla zdrowia, przeznaczone na stały lub czasowy pobyt:',
        ]),
        td([]),
      ],
      [td(['a) nie więcej niż 4 osób']), td(['2,5'])],
      [td(['b) więcej niż 4 osób']), td(['3,0'])],
      [
        td([
          'Pomieszczenia jak wyżej, lecz usytuowane na antresoli, jeżeli nie występują czynniki szkodliwe dla zdrowia',
        ]),
        td(['2,2']),
      ],
      [
        td([
          'Pomieszczenia do pracy',
          sup('**)'),
          ' i innych celów, w których występują czynniki uciążliwe lub szkodliwe dla zdrowia',
        ]),
        td(['3,3']),
      ],
      [
        td([
          'Pomieszczenia przeznaczone na stały pobyt ludzi, jak dyżurki, portiernie, kantory, kioski, w tym kioski usytuowane w halach dworcowych, wystawowych, handlowych, sportowych, jeżeli nie występują czynniki szkodliwe dla zdrowia',
        ]),
        td(['2,2*)']),
      ],
      [td(['Pomieszczenia przeznaczone na czasowy pobyt ludzi:']), td([])],
      [td(['a) jeżeli nie występują czynniki szkodliwe dla zdrowia']), td(['2,2*)'])],
      [td(['b) jeżeli występują czynniki szkodliwe dla zdrowia']), td(['2,5'])],
    ),
    p(
      sup('*)'),
      ' Przy stropach pochyłych jest to wysokość średnia liczona między największą a najmniejszą wysokością pomieszczenia, lecz nie mniejszą niż 1,9 m. Przestrzeni o wysokości poniżej 1,9 m nie zalicza się do odpowiadającej przeznaczeniu danego pomieszczenia.',
    ),
    p(
      sup('**)'),
      ' Wymagania dotyczące minimalnej wysokości pomieszczeń w zakładach pracy określają przepisy o bezpieczeństwie i higienie pracy.',
    ),
  ]),
  section('par:72/ust:2', 'par:72', [
    p(
      'Pomieszczenia, których wysokość powinna, zgodnie z ust. 1, wynosić co najmniej 3 m i 3,3 m, mogą być obniżone do wysokości nie mniejszej niż 2,5 m w przypadku zastosowania wentylacji mechanicznej nawiewno-wywiewnej lub klimatyzacji, pod warunkiem uzyskania zgody państwowego wojewódzkiego inspektora sanitarnego.',
    ),
  ]),
  section('dz:vii', null, null, { title: 'Bezpieczeństwo użytkowania' }),
  section('par:298', 'dz:vii', null),
  section('par:298/ust:1', 'par:298', [
    p(
      'Balustrady przy schodach, pochylniach, portfenetrach, balkonach i loggiach nie powinny mieć ostro zakończonych elementów, a ich konstrukcja powinna zapewniać przeniesienie sił poziomych, określonych w Polskiej Normie dotyczącej podstawowych obciążeń technologicznych i montażowych. Wysokość i wypełnienie płaszczyzn pionowych powinny zapewniać skuteczną ochronę przed wypadnięciem osób. Szklane elementy balustrad powinny być wykonane ze szkła o podwyższonej wytrzymałości na uderzenia, tłukącego się na drobne, nieostre odłamki.',
    ),
  ]),
  section('par:298/ust:2', 'par:298', [
    p(
      'Wysokość i prześwity lub otwory w wypełnieniu balustrad powinny mieć wymiary określone w tabeli:',
    ),
    tableOf(
      [
        th(['Rodzaj budynków (przeznaczenie użytkowe)']),
        th(['Minimalna wysokość balustrady, mierzona do wierzchu poręczy (m)']),
        th([
          'Maksymalny prześwit lub wymiar otworu pomiędzy elementami wypełnienia balustrady (m)',
        ]),
      ],
      [th(['1']), th(['2']), th(['3'])],
      [
        td(['Budynki jednorodzinne i wnętrza mieszkań wielopoziomowych']),
        td(['0,9']),
        td(['nie reguluje się']),
      ],
      [
        td([
          'Budynki wielorodzinne i zamieszkania zbiorowego, oświaty i wychowania oraz ',
          italic('zakładów opieki zdrowotnej'),
          sup('5)'),
        ]),
        td(['1,1']),
        td(['0,12']),
      ],
      [td(['Inne budynki']), td(['1,1']), td(['0,2'])],
    ),
  ]),
  section('par:298/ust:3', 'par:298', [
    p(
      'W budynku, w którym przewiduje się zbiorowe przebywanie dzieci bez stałego nadzoru, balustrady powinny mieć rozwiązania uniemożliwiające wspinanie się na nie oraz zsuwanie się po poręczy.',
    ),
  ]),
  section('par:298/ust:4', 'par:298', [
    p(
      'Przy balustradach lub ścianach przyległych do pochylni, przeznaczonych dla ruchu osób niepełnosprawnych, należy zastosować obustronne poręcze, umieszczone na wysokości 0,75 i 0,9 m od płaszczyzny ruchu.',
    ),
  ]),
  section('par:298/ust:5', 'par:298', [
    p(
      'Poręcze przy schodach zewnętrznych i pochylniach, przed ich początkiem i za końcem, należy przedłużyć o 0,3 m oraz zakończyć w sposób zapewniający bezpieczne użytkowanie.',
    ),
  ]),
  section('par:298/ust:6', 'par:298', [
    p(
      'Poręcze przy schodach i pochylniach powinny być oddalone od ścian, do których są mocowane, co najmniej 0,05 m.',
    ),
  ]),
  section('par:298/ust:7', 'par:298', [
    p(
      'Balustrady oddzielające różne poziomy w halach sportowych, teatrach, kinach, a także w innych budynkach użyteczności publicznej powinny zapewniać bezpieczeństwo użytkowników także w przypadku paniki. Dopuszcza się obniżenie pionowej części balustrady do 0,7 m, pod warunkiem uzupełnienia jej górną częścią poziomą o szerokości dającej łącznie z częścią pionową wymiar co najmniej 1,2 m.',
    ),
  ]),
]
