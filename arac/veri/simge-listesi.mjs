// Simge yapılar: yaklaşık koordinat + OSM adı deseni. tur: bina (varsayılan) | kopru | alan
// Üyeler (gizlenecek binalar) ada uyan dış hatlardan bulunur; komşu gerçek binaları yakalamasın diye desenleri dar tut (Hôtel du Louvre, Shard Place...).
// Köprü ve alanda hat yoktur: üyeler `cokgen` ya da `daire: [[enlem, boylam, yarıçap m]...]` içindeki binalar (yalnizParca: yalnız building:part)
// cokgen [[enlem, boylam]...]: ad yerine bu alanın içindeki tüm binalar (Topkapı 2.-4. avlular, Süleymaniye minareleriyle)
export const SIMGELER = {
  paris: [
    ['eyfel', 48.85837, 2.29448, /tour eiffel/i],
    ['zafer_taki', 48.87379, 2.29503, /arc de triomphe/i],
    ['louvre', 48.86105, 2.33587, /^(palais|pyramide|grands guichets) du louvre|aile (denon|sully|richelieu)|pavillon de l'horloge/i, { r: 420 }],
    ['notre_dame', 48.85297, 2.34990, /notre.dame/i],
    ['sacre_coeur', 48.88670, 2.34310, /sacr[ée].c/i],
    ['montparnasse', 48.84212, 2.32195, /montparnasse/i, { r: 80 }],
    ['invalides', 48.85509, 2.31253, /^h[ôo]tel des invalides|louis des invalides|^[ée]glise du d[ôo]me/i, { r: 200 }],
    ['invalides_kubbe', 48.85503, 2.31263, /^[ée]glise du d[ôo]me/i, { r: 100 }],
    ['grande_arche', 48.89270, 2.23610, /grande arche|arche de la d[ée]fense/i],
  ],
  istanbul: [
    ['ayasofya', 41.00858, 28.98016, /ayasofya|hagia sophia/i],
    ['sultanahmet', 41.00540, 28.97690, /^sultan ?ahmet cami|blue mosque/i],
    ['suleymaniye', 41.01620, 28.96390, /s[üu]leymaniye c/i, { cokgen: [[41.0159, 28.9629], [41.0159, 28.96425], [41.0169, 28.96425], [41.0169, 28.9629]] }],
    ['topkapi', 41.01160, 28.98330, /topkap/i, { cokgen: [[41.01105, 28.9827], [41.0112, 28.9858], [41.0127, 28.9858], [41.0139, 28.9860], [41.0144, 28.9855], [41.0144, 28.9842], [41.0135, 28.9826], [41.0122, 28.9826]] }],
    ['galata_kulesi', 41.02563, 28.97416, /galata kulesi/i, { r: 80 }],
    ['kiz_kulesi', 41.02110, 29.00410, /k[ıi]z kulesi/i],
    ['dolmabahce', 41.03910, 29.00050, /dolmabah[çc]e sara/i, { r: 300 }],
    ['camlica_camii', 41.03420, 29.07100, /[çc]aml[ıi]ca cami/i],
    ['camlica_kulesi', 41.01647, 29.06553, /[çc]aml[ıi]ca (televizyon |tv )?kulesi/i, { r: 200 }],
    ['sehitler_koprusu', 41.04530, 29.03420, /15 temmuz|bo[ğg]azi[çc]i k[öo]pr/i, { tur: 'kopru', r: 1200, daire: [[41.04945, 29.03028, 30], [41.04180, 29.03821, 30]] }],
    ['galata_koprusu', 41.01990, 28.97340, /galata k[öo]pr/i, { tur: 'kopru', r: 500 }],
  ],
  londra: [
    ['big_ben', 51.50070, -0.12458, /elizabeth tower|big ben/i, { r: 60 }],
    ['westminster', 51.49950, -0.12480, /palace of westminster|houses of parliament|^victoria tower$/i, { r: 260 }],
    ['london_eye', 51.50333, -0.11950, /london eye/i, { tur: 'alan', daire: [[51.50334, -0.11968, 75]], yalnizParca: true }],
    ['st_pauls', 51.51382, -0.09840, /^st\.? paul.s cathedral$/i],
    ['tower_bridge', 51.50550, -0.07540, /tower bridge/i, { tur: 'kopru', r: 300, cokgen: [[51.50686, -0.07460], [51.50684, -0.07437], [51.50641, -0.07420], [51.50556, -0.07460], [51.50479, -0.07560], [51.50425, -0.07588], [51.50438, -0.07640], [51.50515, -0.07640], [51.50596, -0.07580], [51.50675, -0.07501]] }],
    ['shard', 51.50450, -0.08650, /^the shard$/i, { r: 100 }],
    ['buckingham', 51.50100, -0.14190, /buckingham palace/i],
    ['tower_of_london', 51.50810, -0.07610, /white tower/i],
    ['gherkin', 51.51450, -0.08030, /30 st\.? mary axe|gherkin/i],
    ['canary_wharf', 51.50490, -0.01950, /one canada square/i],
  ],
  newyork: [
    ['ozgurluk_heykeli', 40.68925, -74.04450, /statue of liberty/i],
    ['empire_state', 40.74844, -73.98566, /empire state/i],
    ['chrysler', 40.75160, -73.97534, /chrysler/i],
    ['one_wtc', 40.71274, -74.01338, /one world trade|^1 world trade/i],
    ['brooklyn_koprusu', 40.70610, -73.99690, /brooklyn bridge/i, { tur: 'kopru', r: 1100, daire: [[40.70727, -73.99833, 30], [40.70410, -73.99436, 20], [40.70931, -74.00090, 20], [40.70198, -73.99170, 20]] }],
    ['manhattan_koprusu', 40.70750, -73.99080, /manhattan bridge/i, { tur: 'kopru', r: 1100, daire: [[40.70881, -73.99149, 20], [40.70512, -73.98943, 20], [40.71081, -73.99259, 30], [40.70309, -73.98830, 30]] }],
    ['rockefeller', 40.75900, -73.97950, /^30 rockefeller|comcast building/i],
  ],
  kapadokya: [
    ['goreme', 38.64310, 34.82890, /./, { tur: 'nokta' }],
    ['uchisar_kalesi', 38.62980, 34.80560, /./, { tur: 'nokta' }],
    ['urgup', 38.63120, 34.91200, /./, { tur: 'nokta' }],
  ],
};
