'use strict';
// What each test gives with each sample, according to the sources. One string per cell:
//   first the outcome: + positive, - negative, ~ differs between studies, donors or samples (~+ mostly positive),
//   then the sources. "r" is not a source: the outcome follows from what the test detects.
// A cell that is not here is not in the sources that were read.
(() => {
  const DOI = 'https://doi.org/';
  const sources = {
    ada: ['Ada County Sheriff (2021), Biology Screening Analytical Method v2.0', 'https://adacounty.id.gov/sheriff/wp-content/uploads/sites/2/2018/10/Biology-AM-v2.0.pdf'],
    akutsu: ['Akutsu et al. (2010), J Forensic Sci 55', DOI + '10.1111/j.1556-4029.2010.01325.x'],
    baker: ['Baker et al. (2011), Forensic Sci Int 212', DOI + '10.1016/j.forsciint.2011.06.013'],
    bardan: ['Bardan et al. (2024), Forensic Sci Int 364', DOI + '10.1016/j.forsciint.2024.112234'],
    basset: ['Basset et al. (2022), Forensic Sci Med Pathol 18', DOI + '10.1007/s12024-021-00453-2'],
    beveridge: ['Beveridge et al. (2024), Forensic Sci Int 361', DOI + '10.1016/j.forsciint.2024.112153'],
    boward: ['Boward & Wilson (2013), J Forensic Leg Med 20', DOI + '10.1016/j.jflm.2013.09.007'],
    brodeur: ['Brodeur et al. (2025), Biology 14, 784', DOI + '10.3390/biology14070784'],
    bruijns: ['Bruijns et al. (2023), Sensors 23, 6201', DOI + '10.3390/s23136201'],
    bryson: ['Bryson et al. (1989), J Forensic Sci Soc 29', DOI + '10.1016/s0015-7368(89)73244-8'],
    canete: ['Cañete et al. (2026), Forensic Sci Int Synergy 12', DOI + '10.1016/j.fsisyn.2026.100691'],
    casali: ['Casali et al. (2020), Sci Justice 60', DOI + '10.1016/j.scijus.2019.10.003'],
    castello: ['Castelló et al. (2009), Talanta 77', DOI + '10.1016/j.talanta.2008.09.008'],
    castello11: ['Castelló et al. (2011), ScientificWorldJournal 11', DOI + '10.1100/tsw.2011.89'],
    douglas: ['Douglas et al. (2023), Sci Justice 63', DOI + '10.1016/j.scijus.2023.04.015'],
    feia: ['Feia & Novroski (2013), J Forensic Sci 58', DOI + '10.1111/j.1556-4029.2012.02267.x'],
    hochmeister: ['Hochmeister et al. (1999), J Forensic Sci 44', 'https://pubmed.ncbi.nlm.nih.gov/10408117/'],
    holtkotter: ['Holtkötter et al. (2018), Int J Legal Med 132', DOI + '10.1007/s00414-017-1719-y'],
    horjan: ['Horjan et al. (2016), J Forensic Leg Med 38', DOI + '10.1016/j.jflm.2015.11.021'],
    howard: ['Howard et al. (2019), Forensic Sci Int 302', DOI + '10.1016/j.forsciint.2019.109885'],
    jaremko: ['Jaremko et al. (2024), Forensic Sci Med Pathol 20', DOI + '10.1007/s12024-023-00718-y'],
    konrad: ['Konrad et al. (2024), Int J Legal Med 138', DOI + '10.1007/s00414-023-03138-3'],
    laffan: ['Laffan et al. (2011), Med Sci Law 51', DOI + '10.1258/msl.2010.010040'],
    macfarlane: ['Macfarlane et al. (2026), Genes 17, 146', DOI + '10.3390/genes17020146'],
    martinez: ['Martínez et al. (2015), Sci Justice 55', DOI + '10.1016/j.scijus.2015.01.008'],
    matheson: ['Matheson et al. (2022), Forensic Sci Int 332', DOI + '10.1016/j.forsciint.2022.111203'],
    meisari: ['Meisari et al. (2024), Open Vet J 14', DOI + '10.5455/OVJ.2024.v14.i10.10'],
    mistek: ['Mistek-Morabito & Lednev (2020), Commun Chem 3', DOI + '10.1038/s42004-020-00424-8'],
    nyc: ['NYC OCME (2014), Serology Procedures Manual', 'https://www.nyc.gov/assets/ocme/downloads/pdf/technical-manuals/forensic-biology-technical-manuals/serology_procedures_052114.pdf'],
    old09: ['Old et al. (2009), J Forensic Sci 54', DOI + '10.1111/j.1556-4029.2009.01055.x'],
    old12: ['Old et al. (2012), J Forensic Sci 57', DOI + '10.1111/j.1556-4029.2011.01968.x'],
    pang07: ['Pang & Cheung (2007), Forensic Sci Int 169', DOI + '10.1016/j.forsciint.2006.07.021'],
    pang08: ['Pang & Cheung (2008), J Forensic Sci 53', DOI + '10.1111/j.1556-4029.2008.00814.x'],
    petersen: ['Petersen & Kovacs (2014), J Forensic Sci 59', DOI + '10.1111/1556-4029.12352'],
    quickenden: ['Quickenden & Creamer (2001), Luminescence 16', DOI + '10.1002/bio.657'],
    rogers: ['Rogers & Williams (2026), J Forensic Sci 71', DOI + '10.1111/1556-4029.70194'],
    steinman: ['Steinman (1995), Forensic Sci Int 72', DOI + '10.1016/0379-0738(95)01703-l'],
    tobe: ['Tobe et al. (2007), J Forensic Sci 52', DOI + '10.1111/j.1556-4029.2006.00324.x'],
    tsai: ['Tsai et al. (2022), Forensic Sci Int 338', DOI + '10.1016/j.forsciint.2022.111389'],
    vennemann: ['Vennemann et al. (2014), Forensic Sci Med Pathol 10', DOI + '10.1007/s12024-013-9515-6'],
    wornes: ['Wornes et al. (2018), Forensic Sci Int 288', DOI + '10.1016/j.forsciint.2018.03.049'],
    zoete: ['de Zoete et al. (2016), Forensic Sci Int Genet 25', DOI + '10.1016/j.fsigen.2016.08.004'],
  };
  const tests = {
    km: { target: 'blood', draw: 'swab', cells: { human: '+tobe,vennemann', menstrual: '+r', postmortem: '+r', animal: '+casali', ferret: '+r', nodule: '+petersen', iron: '+tobe', copper: '+tobe', faeces: '~r' } },
    lmg: { target: 'blood', draw: 'swab', cells: { human: '+tobe,vennemann', menstrual: '+r', postmortem: '+r', animal: '+meisari', ferret: '+r', iron: '+tobe', copper: '+tobe', bleach: '+jaremko', faeces: '~r' } },
    tmb: { target: 'blood', draw: 'strip', cells: { human: '+tobe', menstrual: '+r', postmortem: '+r', animal: '+casali', ferret: '+r', washed: '-howard', iron: '+tobe', copper: '+tobe,matheson', bleach: '~macfarlane', horseradish: '~macfarlane', faeces: '~r' } },
    luminol: { target: 'blood', draw: 'glow', cells: { human: '+tobe', menstrual: '+r', postmortem: '+r', animal: '+r', ferret: '+r', washed: '~howard', iron: '+tobe', copper: '+tobe', bleach: '+castello', horseradish: '+quickenden', faeces: '~r' } },
    hb: { target: 'blood', draw: 'card', cells: { human: '+hochmeister,horjan', menstrual: '+holtkotter,konrad', postmortem: '+konrad,brodeur', animal: '-hochmeister', ferret: '~mistek', washed: '-howard,castello11', nodule: '-r', iron: '-r', copper: '-r', tea: '-r',
      saliva: '~horjan,basset', semen: '~basset', azoo: '~basset', urine: '~basset', vaginal: '~basset', faeces: '~r' } },
    gpa: { target: 'blood', draw: 'card', cells: { human: '+howard,bruijns', menstrual: '+r', postmortem: '+r', animal: '-bruijns', ferret: '-r', washed: '+howard,castello11', nodule: '-r', iron: '-r', copper: '-r', tea: '-r', saliva: '~horjan', faeces: '~r' } },
    dd: { target: 'blood', draw: 'card', cells: { human: '~baker,konrad,brodeur', menstrual: '~+baker,konrad,brodeur', postmortem: '~+brodeur,tsai,konrad', animal: '~bruijns', ferret: '~r', nodule: '-r', iron: '-r', copper: '-r', tea: '-r',
      semen: '-tsai,konrad', azoo: '-r', vaginal: '-tsai,konrad', saliva: '-tsai,konrad', urine: '-tsai,konrad', sweat: '-tsai', faeces: '~r' } },
    ap: { target: 'semen', draw: 'paper', cells: { semen: '+vennemann,steinman', azoo: '+steinman', vaginal: '~bryson,macfarlane,ada', saliva: '~macfarlane', urine: '~ada', milk: '~ada', faeces: '~ada', tea: '+vennemann', horseradish: '~ada' } },
    psa: { target: 'semen', draw: 'card', cells: { semen: '+boward,pang07', azoo: '+boward', vaginal: '~basset,macfarlane', urine: '~rogers,macfarlane,basset', milk: '~basset', saliva: '-basset', human: '-basset', faeces: '~basset,macfarlane', hygiene: '~rogers', detergent: '-r', horseradish: '-r', bleach: '-r', tea: '-r' } },
    sg: { target: 'semen', draw: 'card', cells: { semen: '+old12,pang07', azoo: '+boward,martinez', vaginal: '~old12,laffan,bruijns', urine: '~old12,laffan,bruijns', milk: '-laffan', saliva: '-laffan,old12', human: '-laffan,old12', hygiene: '~rogers', detergent: '-r', horseradish: '-r', bleach: '-r', tea: '-r' } },
    micro: { target: 'semen', draw: 'field', cells: { semen: '+macfarlane,martinez', azoo: '-macfarlane,martinez', urine: '~macfarlane', vaginal: '-r', saliva: '-r', milk: '-r', sweat: '-r', human: '-r', faeces: '-r', detergent: '-r', horseradish: '-r', bleach: '-r', tea: '-r' } },
    phad: { target: 'saliva', draw: 'press', cells: { saliva: '+canete,wornes', milk: '~+canete', semen: '~canete', azoo: '~canete', vaginal: '~canete,wornes', urine: '~canete,wornes', faeces: '~canete', human: '~canete', detergent: '~+canete,feia', bleach: '-canete', horseradish: '~canete' } },
    amy: { target: 'saliva', draw: 'card', cells: { saliva: '+old09,pang08', milk: '~pang08,basset', urine: '~pang08,old09', faeces: '~pang08', semen: '~basset,pang08,old09', azoo: '~basset,pang08', vaginal: '~basset,pang08,old09', sweat: '~basset,pang08', human: '-pang08,old09', detergent: '-feia', horseradish: '-r', bleach: '-r', tea: '-r' } },
    thp: { target: 'urine', draw: 'card', cells: { urine: '+akutsu', human: '-akutsu', saliva: '-akutsu', semen: '-akutsu', azoo: '-akutsu', vaginal: '-akutsu', sweat: '-akutsu', milk: '-r', detergent: '-r', horseradish: '-r', bleach: '-r', tea: '-r' } },
  };
  // The order of the table. The pools are the candidates of a case: R a red-brown stain, L a light one.
  const samples = ['human', 'menstrual', 'postmortem', 'washed', 'animal', 'ferret', 'semen', 'azoo', 'vaginal', 'saliva', 'urine', 'milk', 'sweat', 'faeces', 'nodule', 'iron', 'copper', 'bleach', 'detergent', 'horseradish', 'tea', 'hygiene'];
  const pools = {
    R: ['human', 'menstrual', 'postmortem', 'washed', 'animal', 'ferret', 'faeces', 'nodule', 'iron'],
    L: ['semen', 'azoo', 'vaginal', 'saliva', 'urine', 'milk', 'detergent', 'horseradish', 'bleach', 'tea'],
  };
  globalThis.Data = { sources, tests, samples, pools };
})();
