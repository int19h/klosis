/*
  Vendored from https://github.com/latkerlo/latkerlo-jvotci
  Source files copied from js/docs in upstream repository.
*/

/*
Copyright (c) 2023 Toni Brown (https://codeberg.org/tb148)
Licensed under the Apache License, Version 2.0

Modified by latkerlo (https://github.com/latkerlo), Copyright (c) 2023-2024
*/
const VALID = [
    "bd",
    "bg",
    "bj",
    "bl",
    "bm",
    "bn",
    "br",
    "bv",
    "bz",
    "cf",
    "ck",
    "cl",
    "cm",
    "cn",
    "cp",
    "cr",
    "ct",
    "db",
    "dg",
    "dj",
    "dl",
    "dm",
    "dn",
    "dr",
    "dv",
    "dz",
    "fc",
    "fk",
    "fl",
    "fm",
    "fn",
    "fp",
    "fr",
    "fs",
    "ft",
    "fx",
    "gb",
    "gd",
    "gj",
    "gl",
    "gm",
    "gn",
    "gr",
    "gv",
    "gz",
    "jb",
    "jd",
    "jg",
    "jl",
    "jm",
    "jn",
    "jr",
    "jv",
    "kc",
    "kf",
    "kl",
    "km",
    "kn",
    "kp",
    "kr",
    "ks",
    "kt",
    "lb",
    "lc",
    "ld",
    "lf",
    "lg",
    "lj",
    "lk",
    "lm",
    "ln",
    "lp",
    "lr",
    "ls",
    "lt",
    "lv",
    "lx",
    "lz",
    "mb",
    "mc",
    "md",
    "mf",
    "mg",
    "mj",
    "mk",
    "ml",
    "mn",
    "mp",
    "mr",
    "ms",
    "mt",
    "mv",
    "mx",
    "nb",
    "nc",
    "nd",
    "nf",
    "ng",
    "nj",
    "nk",
    "nl",
    "nm",
    "np",
    "nr",
    "ns",
    "nt",
    "nv",
    "nx",
    "nz",
    "pc",
    "pf",
    "pk",
    "pl",
    "pm",
    "pn",
    "pr",
    "ps",
    "pt",
    "px",
    "rb",
    "rc",
    "rd",
    "rf",
    "rg",
    "rj",
    "rk",
    "rl",
    "rm",
    "rn",
    "rp",
    "rs",
    "rt",
    "rv",
    "rx",
    "rz",
    "sf",
    "sk",
    "sl",
    "sm",
    "sn",
    "sp",
    "sr",
    "st",
    "sx",
    "tc",
    "tf",
    "tk",
    "tl",
    "tm",
    "tn",
    "tp",
    "tr",
    "ts",
    "tx",
    "vb",
    "vd",
    "vg",
    "vj",
    "vl",
    "vm",
    "vn",
    "vr",
    "vz",
    "xf",
    "xl",
    "xm",
    "xn",
    "xp",
    "xr",
    "xs",
    "xt",
    "zb",
    "zd",
    "zg",
    "zl",
    "zm",
    "zn",
    "zr",
    "zv",
];
const MZ_VALID = VALID.concat(["mz"]);
const INITIAL = [
    "bl",
    "br",
    "cf",
    "ck",
    "cl",
    "cm",
    "cn",
    "cp",
    "cr",
    "ct",
    "dj",
    "dr",
    "dz",
    "fl",
    "fr",
    "gl",
    "gr",
    "jb",
    "jd",
    "jg",
    "jm",
    "jv",
    "kl",
    "kr",
    "ml",
    "mr",
    "pl",
    "pr",
    "sf",
    "sk",
    "sl",
    "sm",
    "sn",
    "sp",
    "sr",
    "st",
    "tc",
    "tr",
    "ts",
    "vl",
    "vr",
    "xl",
    "xr",
    "zb",
    "zd",
    "zg",
    "zm",
    "zv",
];
const ZIhEVLA_INITIAL = [
    "bl",
    "br",
    "dr",
    "fl",
    "fr",
    "gl",
    "gr",
    "kl",
    "kr",
    "ml",
    "mr",
    "pl",
    "pr",
    "tr",
    "vl",
    "vr",
];
const BANNED_TRIPLES = [
    "ndj",
    "ndz",
    "ntc",
    "nts",
];
const START_VOWEL_CLUSTERS = [
    "a",
    "e",
    "i",
    "o",
    "u",
    "au",
    "ai",
    "ei",
    "oi"
];
const FOLLOW_VOWEL_CLUSTERS = [
    "ia",
    "ie",
    "ii",
    "io",
    "iu",
    "iau",
    "iai",
    "iei",
    "ioi",
    "ua",
    "ue",
    "ui",
    "uo",
    "uu",
    "uau",
    "uai",
    "uei",
    "uoi"
];
const HYPHENS = [
    "r",
    "n",
    "y",
    "'y",
    "y'",
    "'y'"
];

const RAFSI_LIST = new Map([
    ["babda", []],
    ["bablo", []],
    ["backi", []],
    ["bacru", ["ba'u"]],
    ["badji", []],
    ["badna", []],
    ["badri", ['dri']],
    ["bajra", ['baj']],
    ["bakfu", ['baf']],
    ["bakni", ['bak']],
    ["bakri", []],
    ["baktu", []],
    ["balji", []],
    ["balni", []],
    ["balre", ["ba'e"]],
    ["balto", []],
    ["balvi", ['bav']],
    ["bambu", []],
    ["bamri", []],
    ["bancu", ['bac']],
    ["bandu", ['bad']],
    ["banfi", []],
    ["bangu", ['ban', 'bau']],
    ["banli", ['bal', "ba'i"]],
    ["banro", ["ba'o"]],
    ["banxa", ['bax']],
    ["banzu", ['baz']],
    ["bapli", ['bap', 'bai']],
    ["barda", ['bra']],
    ["bargu", ['bag']],
    ["barja", []],
    ["barna", ["ba'a"]],
    ["bartu", ['bar']],
    ["basfa", []],
    ["baslu", []],
    ["basna", []],
    ["basti", ['bas']],
    ["batci", ['bat']],
    ["batke", []],
    ["bavmi", []],
    ["bavza", []],
    ["baxso", []],
    ["bebna", ['beb']],
    ["bekpi", []],
    ["belta", []],
    ["bemro", ['bem', "be'o"]],
    ["bende", ['bed', "be'e"]],
    ["bengo", ['beg']],
    ["benji", ['bej', "be'i"]],
    ["benre", []],
    ["benzo", []],
    ["bergu", []],
    ["bersa", ['bes', "be'a"]],
    ["berti", ['ber']],
    ["besna", ['ben']],
    ["besto", []],
    ["betfu", ['bef', "be'u"]],
    ["betka", []],
    ["betri", ['bet']],
    ["bevri", ['bev', 'bei']],
    ["bi", ['biv']],
    ["bidju", []],
    ["bifce", ['bic']],
    ["bi'i", ['biz']],
    ["bikla", ['bik']],
    ["bilbo", []],
    ["bilga", ['big']],
    ["bilma", ["bi'a"]],
    ["bilni", ['bil']],
    ["bindo", ['bid']],
    ["binma", []],
    ["binra", []],
    ["binxo", ['bix', "bi'o"]],
    ["birco", []],
    ["birje", []],
    ["birka", ['bir']],
    ["birti", ['bit']],
    ["bisli", ['bis']],
    ["bitco", []],
    ["bitmu", ['bim', "bi'u"]],
    ["bitni", []],
    ["blabi", ['lab']],
    ["blaci", []],
    ["blanu", ['bla']],
    ["bliku", ['bli']],
    ["blina", []],
    ["blolo", []],
    ["bloti", ['lot', "lo'i", 'blo']],
    ["bluji", []],
    ["bo", ['bor']],
    ["bolci", ['bol', 'boi']],
    ["bongu", ['bog', "bo'u"]],
    ["bonta", []],
    ["borma", []],
    ["boske", []],
    ["botpi", ['bot', "bo'i"]],
    ["boxfo", ['bof', "bo'o"]],
    ["boxna", ['bon', "bo'a"]],
    ["bradi", []],
    ["brano", []],
    ["bratu", []],
    ["bravi", []],
    ["brazo", ['raz']],
    ["bredi", ['red', 'bre']],
    ["bridi", ['bri']],
    ["brife", ['bif', "bi'e"]],
    ["briju", ['bij']],
    ["brito", ['rit']],
    ["brivo", []],
    ["broda", ['rod']],
    ["brode", ["bo'e"]],
    ["brodi", []],
    ["brodo", []],
    ["brodu", []],
    ["bruci", []],
    ["bruna", ['bun', "bu'a"]],
    ["bu", ['bus', "bu'i"]],
    ["bu'a", ['bul']],
    ["budjo", ['buj', "bu'o"]],
    ["budza", []],
    ["bukpu", ['buk', "bu'u"]],
    ["bumru", ['bum']],
    ["bunda", ['bud']],
    ["bunre", ['bur', "bu'e"]],
    ["buntu", []],
    ["bunxa", []],
    ["burcu", ['bru']],
    ["burka", []],
    ["burna", []],
    ["buvla", []],
    ["ca'a", ['caz']],
    ["cabna", ['cab']],
    ["cabra", ["ca'a"]],
    ["cacra", []],
    ["cadga", []],
    ["cadma", []],
    ["cadzu", ['dzu']],
    ["cafne", ['caf']],
    ["cagna", []],
    ["cajni", []],
    ["cakla", []],
    ["calku", ['cak']],
    ["calse", []],
    ["campu", []],
    ["canci", []],
    ["cando", ['cad']],
    ["cange", ['cag']],
    ["canja", ['caj']],
    ["canko", ["ca'o"]],
    ["canlu", ['cal', "ca'u"]],
    ["canma", []],
    ["canpa", ['cna']],
    ["canre", ['can']],
    ["canti", []],
    ["carce", []],
    ["carfu", []],
    ["carmi", ['cam', 'cai']],
    ["carna", ['car']],
    ["cartu", ['cat']],
    ["carvi", ['cav']],
    ["casnu", ['snu']],
    ["catke", ["ca'e"]],
    ["catlu", ['cta']],
    ["catni", ["ca'i"]],
    ["catra", []],
    ["caxno", ['cax']],
    ["ce", ['cec']],
    ["cecla", ['cel', "ce'a"]],
    ["cecmu", ['cem', "ce'u"]],
    ["cedra", []],
    ["ce'i", ['cez']],
    ["celdi", ['cle']],
    ["celxa", []],
    ["cenba", ['cne']],
    ["cendo", []],
    ["censa", ['ces']],
    ["centi", ['cen']],
    ["ce'o", ["ce'o"]],
    ["cerda", ['ced']],
    ["cerni", ['cer']],
    ["certu", ['cre']],
    ["cevni", ['cev', 'cei']],
    ["cfale", []],
    ["cfari", ['cfa']],
    ["cfika", ['fik', "fi'a"]],
    ["cfila", ['cfi']],
    ["cfine", []],
    ["cfipu", ["fi'u"]],
    ["ci", ['cib']],
    ["ciblu", ['blu']],
    ["cicna", []],
    ["cidja", ['dja']],
    ["cidni", ['cid']],
    ["cidro", ['dro']],
    ["cifnu", ['cif']],
    ["cigla", ['cig']],
    ["cikna", ['cik']],
    ["cikre", []],
    ["ciksi", ['cki']],
    ["cilce", ['cic']],
    ["cilfu", []],
    ["cilga", []],
    ["cilmo", ['cim']],
    ["cilre", ['cli']],
    ["cilta", ['cil']],
    ["cimde", []],
    ["cimle", []],
    ["cimni", []],
    ["cimra", []],
    ["cinba", []],
    ["cindu", []],
    ["cinfo", []],
    ["cinje", ['cij']],
    ["cinki", []],
    ["cinla", []],
    ["cinmo", ['cni']],
    ["cinri", ["ci'i"]],
    ["cinse", ['cin']],
    ["cinta", []],
    ["cinza", []],
    ["cipni", ['cpi']],
    ["cipra", ['cip']],
    ["cirko", ['cri']],
    ["cirla", []],
    ["ciska", ["ci'a"]],
    ["cisma", []],
    ["cisni", []],
    ["ciste", ["ci'e"]],
    ["citka", ['cti']],
    ["citno", ['cit', "ci'o"]],
    ["citri", ['cir']],
    ["citsi", []],
    ["civla", ['civ']],
    ["cizra", ['ciz']],
    ["ckabu", []],
    ["ckafi", ['kaf']],
    ["ckaji", ['kai']],
    ["ckana", ['cka']],
    ["ckape", ['cap']],
    ["ckasu", ['cas']],
    ["ckeji", ['kej', 'cke']],
    ["ckeno", []],
    ["ckiku", ['kik']],
    ["ckilu", ["ci'u"]],
    ["ckini", ["ki'i"]],
    ["ckire", ['kir']],
    ["ckopi", []],
    ["ckule", ['kul', "cu'e"]],
    ["ckunu", ["ku'u"]],
    ["cladu", ['lau']],
    ["clafi", []],
    ["clani", ['cla']],
    ["claxu", ['cau']],
    ["clenu", []],
    ["cletu", []],
    ["clika", []],
    ["clinu", []],
    ["clira", ['lir']],
    ["clite", ['lit']],
    ["cliva", ['liv', "li'a"]],
    ["clupa", ['cup']],
    ["cmaci", []],
    ["cmalu", ['cma']],
    ["cmana", ["ma'a"]],
    ["cmavo", ["ma'o"]],
    ["cmene", ["me'e", 'cme']],
    ["cmero", []],
    ["cmeta", []],
    ["cmevo", []],
    ["cmiju", []],
    ["cmila", ["mi'a"]],
    ["cmima", ['mim', 'cmi']],
    ["cmoni", ["co'i", 'cmo']],
    ["cnano", ["na'o"]],
    ["cnata", []],
    ["cnebo", ['neb', "ne'o"]],
    ["cnemu", ['nem', "ne'u"]],
    ["cnici", ['nic']],
    ["cnida", []],
    ["cnino", ['nin', "ni'o"]],
    ["cnisa", ['nis']],
    ["cnita", ['nit', "ni'a"]],
    ["co", ['col']],
    ["co'a", ["co'a"]],
    ["co'e", ['com', "co'e"]],
    ["cokcu", ['cko']],
    ["cokte", []],
    ["condi", ['con', 'cno', 'coi']],
    ["conka", []],
    ["corci", ['coc']],
    ["cortu", ['cor', 'cro']],
    ["cotci", []],
    ["co'u", ["co'u"]],
    ["cpacu", ['cpa']],
    ["cpana", []],
    ["cpare", ['par']],
    ["cpedu", ['cpe']],
    ["cpina", []],
    ["cpixa", []],
    ["cradi", []],
    ["crami", []],
    ["crane", ['cra']],
    ["cravi", []],
    ["creka", ['cek']],
    ["crepu", ['rep']],
    ["creze", []],
    ["cribe", ['rib']],
    ["crida", ['rid']],
    ["crino", ["ri'o"]],
    ["cripu", ['rip']],
    ["crisa", ['cis']],
    ["critu", []],
    ["ctaru", []],
    ["ctebi", ['teb']],
    ["cteki", ['tek', "ce'i"]],
    ["ctera", []],
    ["ctile", []],
    ["ctino", ["ti'o"]],
    ["ctuca", ['ctu']],
    ["cukla", ['cuk']],
    ["cukre", []],
    ["cukse", []],
    ["cukta", ['cku']],
    ["culno", ['clu']],
    ["cumba", []],
    ["cumki", ['cum', "cu'i"]],
    ["cumla", ['cul']],
    ["cunmi", []],
    ["cunso", ['cun', "cu'o"]],
    ["cuntu", ["cu'u"]],
    ["cupra", ['pra']],
    ["curmi", ['cru']],
    ["curnu", ['cur']],
    ["curve", ['cuv']],
    ["cusku", ['cus', 'sku']],
    ["cusna", []],
    ["cuspe", []],
    ["cutci", ['cuc']],
    ["cutne", ['cut']],
    ["cuxna", ['cux', "cu'a"]],
    ["da", ['dav', 'dza']],
    ["da'a", ['daz']],
    ["dacru", ['dac']],
    ["dacti", ['dai']],
    ["dadjo", ['daj']],
    ["dajbu", []],
    ["dajne", []],
    ["dakfu", ['dak']],
    ["dakli", []],
    ["dalti", []],
    ["damba", ['dab', "da'a"]],
    ["damko", []],
    ["damri", []],
    ["danci", []],
    ["dandu", ['dad']],
    ["danfu", ['daf']],
    ["danke", []],
    ["danlu", ['dal', "da'u"]],
    ["danmo", ['dam']],
    ["danre", ["da'e"]],
    ["dansu", []],
    ["danti", ['dan']],
    ["daplu", ['plu']],
    ["dapma", ['dap']],
    ["darca", []],
    ["dardu", []],
    ["dargu", ['dag']],
    ["darlu", ['dau']],
    ["darno", ['dar', "da'o"]],
    ["darsi", []],
    ["darxi", ['dax', "da'i"]],
    ["daski", []],
    ["dasni", ['das']],
    ["daspo", ['spo']],
    ["dasri", ['sri']],
    ["datca", []],
    ["datka", []],
    ["datni", []],
    ["datro", []],
    ["datru", []],
    ["datxo", []],
    ["decti", ['dec']],
    ["degji", ['deg']],
    ["dejni", ['dej']],
    ["dekpu", []],
    ["dekto", ['dek']],
    ["delca", []],
    ["delno", ['del', "de'o"]],
    ["delta", []],
    ["dembi", ['deb']],
    ["denci", ['den', "de'i"]],
    ["dendi", []],
    ["denmi", ['dem']],
    ["denpa", ['dep', "de'a"]],
    ["dertu", ['der', "de'u"]],
    ["derxi", ['dre']],
    ["desku", ['des']],
    ["detri", ['det']],
    ["dicma", []],
    ["dicra", ['dir']],
    ["didni", []],
    ["digno", []],
    ["dikca", ['dic']],
    ["diklo", ['klo']],
    ["dikni", ['dik']],
    ["dilcu", []],
    ["dildo", []],
    ["dilma", []],
    ["dilnu", ['dil']],
    ["dimna", ['dim']],
    ["dindi", ['did']],
    ["dinju", ['dij', "di'u"]],
    ["dinko", ["di'o"]],
    ["dinso", ['dis']],
    ["dinti", []],
    ["dirba", ['dib']],
    ["dirce", ["di'e"]],
    ["dirgo", ['dig']],
    ["disko", []],
    ["ditcu", ['dit']],
    ["divzi", []],
    ["dizlo", ['diz', 'dzi']],
    ["djacu", ['jac', 'jau']],
    ["djedi", ['dje', 'dei']],
    ["djica", ['dji']],
    ["djika", []],
    ["djine", ['jin']],
    ["djuno", ['jun', "ju'o"]],
    ["do", ['don', 'doi']],
    ["dokcu", ["do'u"]],
    ["dolna", ['dol']],
    ["donri", ['dor', "do'i"]],
    ["dotco", ['dot', "do'o"]],
    ["draci", []],
    ["drani", ['dra']],
    ["drata", ['dat']],
    ["drisu", []],
    ["drudi", ['rud', 'dru']],
    ["du", ['dub', "du'o"]],
    ["dugri", ['dug']],
    ["dukni", []],
    ["dukse", ['dus', "du'e"]],
    ["dukti", ['dut']],
    ["dulnu", []],
    ["dunda", ['dud', "du'a"]],
    ["dunja", ['duj']],
    ["dunku", ['duk', "du'u"]],
    ["dunli", ['dun', "du'i"]],
    ["dunra", ['dur']],
    ["durna", []],
    ["dutso", []],
    ["du'u", ['dum']],
    ["dzama", []],
    ["dzena", ['dze']],
    ["dzipo", ['zip', "zi'o"]],
    ["dzoli", ['dzo']],
    ["dzuli", []],
    ["dzuma", []],
    ["facki", ['fak', "fa'i"]],
    ["facni", []],
    ["fadni", ['fad']],
    ["fagri", ['fag']],
    ["falnu", ['fan']],
    ["famti", []],
    ["fancu", []],
    ["fange", []],
    ["fanji", []],
    ["fanmo", ['fam', "fa'o"]],
    ["fanri", []],
    ["fanta", []],
    ["fanva", []],
    ["fanza", ['faz']],
    ["fapro", ['fap', 'pro']],
    ["fardu", []],
    ["farka", []],
    ["farlu", ['fal', "fa'u"]],
    ["farna", ['far', "fa'a"]],
    ["farvi", ['fav']],
    ["fasnu", ['fau']],
    ["fatci", ['fac']],
    ["fatne", ['fat', "fa'e"]],
    ["fatri", ['fai']],
    ["febvi", ['feb']],
    ["fegli", []],
    ["femti", ['fem']],
    ["fendi", ['fed']],
    ["fenfa", []],
    ["fengu", ['feg', "fe'u"]],
    ["fenki", ['fek']],
    ["fenra", ['fer', "fe'a"]],
    ["fenso", ['fen', "fe'o"]],
    ["fepni", ['fep', 'fei']],
    ["fepri", []],
    ["ferti", ['fre']],
    ["festi", ['fes']],
    ["fetsi", ['fet', "fe'i"]],
    ["fibra", []],
    ["fidna", ['fid']],
    ["figre", ['fig']],
    ["filso", ['fis']],
    ["finpe", ['fip', "fi'e"]],
    ["finti", ['fin', "fi'i"]],
    ["firca", []],
    ["fisli", []],
    ["fizbu", []],
    ["fizde", ['fiz']],
    ["flaci", []],
    ["flalu", ['fla']],
    ["flani", []],
    ["flecu", ['fle']],
    ["flese", ['les']],
    ["fliba", ['fli']],
    ["flipo", []],
    ["flira", ['fir']],
    ["fo'a", ["fo'a"]],
    ["fo'e", ["fo'e"]],
    ["fo'i", ["fo'i"]],
    ["foldi", ['flo', 'foi']],
    ["fonmo", ['fom', "fo'o"]],
    ["fonto", []],
    ["fonxa", ['fon']],
    ["forca", ['fro']],
    ["forse", []],
    ["fraso", ['fas']],
    ["frati", ['fra']],
    ["fraxu", ['fax']],
    ["frica", ['fic']],
    ["friko", ["fi'o"]],
    ["frili", ['fil']],
    ["frinu", []],
    ["friti", ['fit']],
    ["frumu", ['fru']],
    ["fugvo", []],
    ["fukpi", ['fuk', "fu'i"]],
    ["fulta", ['ful', 'flu']],
    ["funca", ['fun', "fu'a"]],
    ["fusra", ['fur']],
    ["fuvla", []],
    ["fuzme", ['fuz', "fu'e"]],
    ["gacri", ['gai']],
    ["gadri", ['gad']],
    ["galfi", ['gaf', "ga'i"]],
    ["galki", []],
    ["galtu", ['gal', "ga'u"]],
    ["galxe", []],
    ["ganda", []],
    ["ganlo", ["ga'o"]],
    ["ganra", ['gan']],
    ["ganse", ['gas', "ga'e"]],
    ["ganti", []],
    ["ganvi", []],
    ["ganxo", ['gax']],
    ["ganzu", ['gaz']],
    ["gapci", ['gac']],
    ["gapru", ['gap']],
    ["gardu", []],
    ["garna", ['gar']],
    ["gasnu", ['gau']],
    ["gaspo", []],
    ["gasta", ['gat']],
    ["gelga", []],
    ["genja", ['gej']],
    ["gento", ['get', "ge'o"]],
    ["genxu", ['gex']],
    ["gerku", ['ger', "ge'u"]],
    ["germo", ['gem']],
    ["gerna", ['gen', "ge'a"]],
    ["gicmu", []],
    ["gidva", ['gid', "gi'a"]],
    ["gigdo", ['gig', "gi'o"]],
    ["ginka", ['gik']],
    ["girzu", ['gir', 'gri']],
    ["gismu", ['gim', "gi'u"]],
    ["glare", ['gla']],
    ["gleki", ['gek', 'gei']],
    ["gletu", ['let', 'gle']],
    ["glico", ['gic', 'gli']],
    ["glife", []],
    ["glosa", []],
    ["gluli", []],
    ["gluta", ['glu']],
    ["gocti", ['goc']],
    ["gomja", ['gom']],
    ["gomsi", []],
    ["gonte", []],
    ["gotro", ['got']],
    ["gradu", ['rau']],
    ["grafu", []],
    ["grake", ['gra']],
    ["grame", []],
    ["grana", ["ga'a"]],
    ["grasu", ['ras']],
    ["grava", ['gav']],
    ["greku", ['rek']],
    ["grusi", ['rus']],
    ["grute", ['rut']],
    ["gubni", ['gub']],
    ["gugde", ['gug', "gu'e"]],
    ["gugle", []],
    ["gumri", []],
    ["gundi", ['gud']],
    ["gunka", ['gun', "gu'a"]],
    ["gunma", ['gum']],
    ["gunro", ['gur', "gu'o"]],
    ["gunse", []],
    ["gunta", ['gut']],
    ["gurni", ['gru']],
    ["guska", ['guk']],
    ["gusni", ['gus', "gu'i"]],
    ["gusta", []],
    ["gutci", ['guc']],
    ["gutra", []],
    ["guzme", ['guz', 'zme']],
    ["ja", ['jav']],
    ["jabre", []],
    ["jadji", []],
    ["jadni", ['jad', "ja'i"]],
    ["jai", ['jax']],
    ["jakne", []],
    ["jaktu", []],
    ["jaldi", []],
    ["jalge", ['jag', "ja'e"]],
    ["jalna", []],
    ["jalra", []],
    ["jamfu", ['jaf', 'jma']],
    ["jamna", ['jam']],
    ["janbe", ['jab']],
    ["janco", ['jan']],
    ["janka", []],
    ["janli", ['jal']],
    ["jansu", ['jas']],
    ["janta", ['jat']],
    ["jarbu", []],
    ["jarco", ["ja'o"]],
    ["jarki", ['jak']],
    ["jaspu", ['jap']],
    ["jatna", ["ja'a"]],
    ["jatsu", []],
    ["javni", ['jva']],
    ["jbama", ['bam']],
    ["jbari", ['jba']],
    ["jbena", ['jbe']],
    ["jbera", ['jer']],
    ["jbini", ['bin', "bi'i"]],
    ["jbobo", []],
    ["jdari", ['jar']],
    ["jdice", ['jdi']],
    ["jdika", []],
    ["jdima", ["di'a"]],
    ["jdini", ['din', "di'i"]],
    ["jduli", ['dul', 'jdu']],
    ["je", ['jev', 'jve']],
    ["jecta", ['jec', "je'a"]],
    ["jeftu", ['jef']],
    ["jegvo", ['jeg', "je'o"]],
    ["jei", ['jez']],
    ["jelca", ['jel']],
    ["jemna", ['jme']],
    ["jenca", ['jen']],
    ["jendu", ['jed']],
    ["jenje", []],
    ["jenmi", ['jem', 'jei']],
    ["jensi", []],
    ["jerna", []],
    ["jersi", ["je'i"]],
    ["jerxo", ['jex']],
    ["jesni", ['jes']],
    ["jetce", ["je'e"]],
    ["jetnu", ['jet', "je'u"]],
    ["jgalu", ["ja'u"]],
    ["jganu", ['jga']],
    ["jgari", ['jai']],
    ["jgena", ['jge']],
    ["jgina", ['gin']],
    ["jgira", ['jgi']],
    ["jgita", ['git']],
    ["jguna", ['jgu']],
    ["jguvi", []],
    ["jibni", ['jbi']],
    ["jibri", ['jib']],
    ["jicfo", []],
    ["jicla", []],
    ["jicmu", ['cmu']],
    ["jidge", ['jid']],
    ["jijgi", []],
    ["jijnu", ['jij']],
    ["jikca", ['jik']],
    ["jikfi", []],
    ["jikni", []],
    ["jikru", []],
    ["jilka", ['jil']],
    ["jilra", []],
    ["jimca", ['jic']],
    ["jimpe", ['jmi']],
    ["jimte", ['jit']],
    ["jinci", []],
    ["jinda", []],
    ["jinga", ['jig', "ji'a"]],
    ["jinku", []],
    ["jinme", ['jim']],
    ["jinru", ['jir']],
    ["jinsa", ['jis']],
    ["jinto", []],
    ["jinvi", ['jiv', "ji'i"]],
    ["jinzi", ['jiz']],
    ["jipci", []],
    ["jipno", ['jip', "ji'o"]],
    ["jirna", []],
    ["jisra", []],
    ["jitfa", ['jif']],
    ["jitni", []],
    ["jitro", ['tro']],
    ["jivbu", []],
    ["jivna", ['jvi']],
    ["jmaji", ['jaj']],
    ["jmedu", []],
    ["jmice", []],
    ["jmifa", []],
    ["jmina", ['min']],
    ["jmite", []],
    ["jmive", ['miv', "ji'e"]],
    ["jo", ['jov']],
    ["jo'e", ['jom']],
    ["joi", ['jol', 'joi']],
    ["jonse", ['jos']],
    ["jordo", ['jor', "jo'o"]],
    ["jorne", ['jon', "jo'e"]],
    ["jo'u", ["jo'u"]],
    ["ju", ['juv']],
    ["jubme", ['jub', 'jbu']],
    ["judri", []],
    ["jufra", ['juf', "ju'a"]],
    ["jukni", ['juk']],
    ["jukpa", ['jup']],
    ["julne", ["ju'e"]],
    ["julro", []],
    ["jundi", ['jud', "ju'i"]],
    ["jungo", ['jug']],
    ["junla", ['jul']],
    ["junri", ['jur']],
    ["junta", []],
    ["jurme", ['jum']],
    ["jursa", ['jus']],
    ["jutsi", ['jut']],
    ["juxre", ['jux']],
    ["jvinu", ['vin', "ji'u"]],
    ["jviso", []],
    ["jvoso", ['vos']],
    ["ka", ['kam']],
    ["kabri", []],
    ["kacma", []],
    ["kadno", []],
    ["kafke", []],
    ["kagni", ['kag']],
    ["kajde", ['jde']],
    ["kajna", []],
    ["kakne", ["ka'e"]],
    ["kakpa", []],
    ["kakti", []],
    ["kalci", []],
    ["kalpi", []],
    ["kalri", ['kar']],
    ["kalsa", ['kas']],
    ["kalte", ['kat']],
    ["kamju", []],
    ["kamni", []],
    ["kampu", ['kau']],
    ["kamre", []],
    ["kamro", []],
    ["kanba", []],
    ["kancu", ['kac']],
    ["kandi", ['kad']],
    ["kanji", ['kaj']],
    ["kanla", ['kal']],
    ["kanpe", []],
    ["kanro", ["ka'o"]],
    ["kansa", ['kan']],
    ["kantu", ["ka'u"]],
    ["kanxe", ['kax']],
    ["kapli", []],
    ["kapsi", []],
    ["karbi", ['kab']],
    ["karce", []],
    ["karda", []],
    ["kargu", []],
    ["karki", []],
    ["karli", []],
    ["karmo", []],
    ["karni", []],
    ["karpa", []],
    ["katci", []],
    ["katna", ["ka'a"]],
    ["katso", []],
    ["kavbu", ['kav']],
    ["kavzi", []],
    ["kazmi", []],
    ["kazra", ['kaz']],
    ["ke", ['kem']],
    ["kebzo", []],
    ["kecti", ['kec', "ke'i"]],
    ["ke'e", ['kep', "ke'e"]],
    ["kei", ['kez']],
    ["kekli", ['kek']],
    ["kekti", []],
    ["kelci", ['kel', 'kei']],
    ["kelto", []],
    ["kelvo", ["ke'o"]],
    ["kenka", []],
    ["kenra", ['ken']],
    ["kensa", ['kes']],
    ["kerfa", ['kre']],
    ["kerlo", ['ker']],
    ["kerni", []],
    ["kesfi", []],
    ["kesri", []],
    ["ketco", ['ket', 'tco']],
    ["ketli", []],
    ["ketro", []],
    ["ketsu", []],
    ["kevna", ['kev', "ke'a"]],
    ["kibro", ['kib']],
    ["kicne", ['kic', "ki'e"]],
    ["kicra", []],
    ["kijno", ['kij']],
    ["kilga", []],
    ["kilma", ['kim']],
    ["kilto", ["ki'o"]],
    ["kinda", []],
    ["kinfi", []],
    ["kinli", ['kil']],
    ["kinmu", []],
    ["kinra", []],
    ["kipsi", []],
    ["kisto", ['kis']],
    ["klaji", ['laj']],
    ["klaku", ['kak']],
    ["klama", ['kla']],
    ["klani", ['lai']],
    ["klaso", []],
    ["klesi", ['kle', 'lei']],
    ["kligo", ['kig']],
    ["kliki", []],
    ["klina", ['kli']],
    ["kliru", []],
    ["kliti", ['kit']],
    ["kloje", []],
    ["klupe", ['lup', "lu'e"]],
    ["kluza", ['luz']],
    ["kobli", ['kob', "ko'i"]],
    ["kogno", []],
    ["kojna", ['koj', "ko'a"]],
    ["kokso", []],
    ["kolme", ['kol', "ko'e"]],
    ["komcu", ['kom']],
    ["konju", ['kon', "ko'u"]],
    ["konve", []],
    ["korbi", ['kor', 'koi']],
    ["korcu", ['kro']],
    ["kordu", []],
    ["korja", []],
    ["korka", ['kok']],
    ["korle", []],
    ["korvo", []],
    ["kosmu", []],
    ["kosta", ['kos']],
    ["krali", []],
    ["kramu", []],
    ["krasi", ['kra']],
    ["krati", ["ka'i"]],
    ["krefu", ['ref', "ke'u"]],
    ["krici", ['kri']],
    ["krili", []],
    ["krinu", ['rin', "ki'u"]],
    ["krixa", ['kix', "ki'a"]],
    ["kroke", []],
    ["kroxo", []],
    ["kruca", ['kuc']],
    ["kruji", ['ruj']],
    ["kruvi", ['ruv', 'kru']],
    ["ku'a", ['kuz']],
    ["kubli", ['kub']],
    ["kucli", []],
    ["kufra", ['kuf']],
    ["kukru", []],
    ["kukte", ['kuk']],
    ["kulnu", ['klu']],
    ["kumfa", ['kum', "ku'a"]],
    ["kumte", []],
    ["kunra", ['kun']],
    ["kunti", ['kut']],
    ["kurfa", ['kur']],
    ["kurji", ['kuj', "ku'i"]],
    ["kurki", []],
    ["kurti", []],
    ["kuspe", ['kup', "ku'e"]],
    ["kusru", ['kus']],
    ["labno", []],
    ["lacni", []],
    ["lacpu", ['lap', 'cpu']],
    ["lacri", ['lac']],
    ["ladlo", []],
    ["ladru", ['lad']],
    ["lafti", ['laf']],
    ["lakne", ["la'e"]],
    ["lakse", ['lak']],
    ["laldo", []],
    ["lalxu", ["la'u"]],
    ["lamda", []],
    ["lamdu", []],
    ["lamji", ['lam', "la'i"]],
    ["lanbi", []],
    ["lanci", []],
    ["landa", []],
    ["langi", []],
    ["lanka", []],
    ["lanli", ['lal']],
    ["lanme", ['lan']],
    ["lanru", []],
    ["lante", []],
    ["lanxe", ['lax']],
    ["lanzu", ['laz']],
    ["larcu", ['lar']],
    ["larki", []],
    ["larva", []],
    ["lasna", ["la'a"]],
    ["lastu", []],
    ["latci", []],
    ["latmo", ["la'o"]],
    ["latna", []],
    ["laxte", []],
    ["lazni", []],
    ["lebna", ['leb', "le'a"]],
    ["le'e", ['lem']],
    ["lelde", []],
    ["lelxe", ['lel']],
    ["lenga", []],
    ["lengu", []],
    ["lenjo", ['len', "le'o"]],
    ["lenku", ['lek']],
    ["lerci", ['lec']],
    ["lerfu", ['ler', "le'u"]],
    ["letci", []],
    ["libjo", ['lib']],
    ["licne", []],
    ["lidne", ["li'e"]],
    ["lifri", ['lif', 'fri']],
    ["ligma", []],
    ["li'i", ['liz']],
    ["lijda", ['jda']],
    ["likse", []],
    ["lilvo", []],
    ["limfa", []],
    ["limna", ['lim']],
    ["lince", []],
    ["lindi", ['lid']],
    ["linga", []],
    ["linji", ['lij', "li'i"]],
    ["linme", []],
    ["linsi", ['lin']],
    ["linto", ["li'o"]],
    ["lisri", ['lis']],
    ["liste", ['ste']],
    ["litce", ['lic']],
    ["litki", ['lik']],
    ["litru", ["li'u"]],
    ["livga", []],
    ["livla", ['lil']],
    ["lo'e", ['lom']],
    ["logji", ['loj']],
    ["loglo", ['log', 'glo']],
    ["lojbo", ['lob', 'jbo']],
    ["lojgo", []],
    ["lokra", []],
    ["loldi", ['lol', 'loi']],
    ["lorxu", ['lor', "lo'u"]],
    ["losmo", ['los']],
    ["losto", []],
    ["lubma", []],
    ["lubno", ["lu'o"]],
    ["lucpa", []],
    ["lujvo", ['luv', 'jvo']],
    ["luksi", ['luk']],
    ["lumci", ['lum', "lu'i"]],
    ["lunbe", ['lub']],
    ["lungo", []],
    ["lunra", ['lur']],
    ["lunsa", ['lus']],
    ["luska", []],
    ["lusto", []],
    ["mabla", ['mal']],
    ["mabru", ['mab']],
    ["macnu", ['cnu']],
    ["majga", []],
    ["majgo", ['jgo']],
    ["majvu", []],
    ["makcu", ["ma'u"]],
    ["makfa", ['maf']],
    ["maksi", ['mak']],
    ["malbu", []],
    ["malsi", ['mas']],
    ["maltu", []],
    ["malve", []],
    ["mamta", ['mam']],
    ["manci", ['mac']],
    ["manfo", []],
    ["mango", []],
    ["manku", ['man']],
    ["manri", ['mar']],
    ["mansa", []],
    ["manti", []],
    ["manva", []],
    ["mapku", ['map']],
    ["mapni", []],
    ["mapra", []],
    ["mapti", ['mat']],
    ["marbi", ['mra']],
    ["marce", ["ma'e"]],
    ["marde", ['mad']],
    ["margu", ['mag']],
    ["marji", ['maj', 'mai']],
    ["marna", []],
    ["marxa", ['max']],
    ["maska", []],
    ["masno", ['sno']],
    ["masti", ["ma'i"]],
    ["matci", []],
    ["matli", []],
    ["matne", []],
    ["matra", []],
    ["matxe", []],
    ["mavji", ['mav']],
    ["maxri", ['xri']],
    ["mebri", ['meb']],
    ["medzo", []],
    ["megdo", ['meg']],
    ["mei", ['mem', 'mei']],
    ["mekca", []],
    ["mekso", ['mek', "me'o"]],
    ["melbi", ['mel', 'mle']],
    ["meljo", ['mej']],
    ["melmi", []],
    ["menli", ['men']],
    ["menre", []],
    ["mensi", ['mes', "me'i"]],
    ["mentu", ['met', "me'u"]],
    ["merko", ['mer']],
    ["merli", ['mre']],
    ["mespo", []],
    ["metfo", []],
    ["metro", []],
    ["mexno", ['mex']],
    ["mi", ['mib']],
    ["midju", ['mij']],
    ["mifra", ['mif']],
    ["mikce", ['mic']],
    ["mikri", ['mik']],
    ["milti", ['mil']],
    ["milxe", ['mli']],
    ["mimta", []],
    ["minde", ['mid', "mi'e"]],
    ["minji", ["mi'i"]],
    ["minli", []],
    ["minra", ['mir']],
    ["mintu", ['mit', "mi'u"]],
    ["mipri", ['mip']],
    ["mirli", []],
    ["misno", ['mis', "mi'o"]],
    ["misro", []],
    ["miste", []],
    ["mitre", ['tre']],
    ["mixre", ['mix', 'xre']],
    ["mlana", ['mla']],
    ["mlatu", ['lat']],
    ["mleca", ['mec', "me'a"]],
    ["mledi", ['led']],
    ["mluni", ['lun']],
    ["mo'a", ['mob']],
    ["modju", []],
    ["modzi", []],
    ["mogle", []],
    ["mo'i", ['mov']],
    ["moi", ['mom', 'moi']],
    ["mokca", ['moc']],
    ["moklu", ['mol', "mo'u"]],
    ["molki", ['mlo']],
    ["molro", ["mo'o"]],
    ["mondo", []],
    ["morji", ['moj', "mo'i"]],
    ["morko", ['mor']],
    ["mormo", []],
    ["morna", ['mon', "mo'a"]],
    ["morsi", ['mro']],
    ["mosra", ['mos']],
    ["moxna", []],
    ["mraji", []],
    ["mrilu", ['mri']],
    ["mruli", ['mru']],
    ["mu", ['mum']],
    ["mucti", ['mut']],
    ["mudri", ['mud']],
    ["mu'e", ['muf']],
    ["mugle", []],
    ["mukti", ['muk', "mu'i"]],
    ["mulno", ['mul', "mu'o"]],
    ["munje", ['muj', "mu'e"]],
    ["munpi", []],
    ["mupli", ['mup']],
    ["murse", []],
    ["murta", ['mur', "mu'a"]],
    ["muslo", ['mus']],
    ["mutce", ['tce']],
    ["muvdu", ['muv', "mu'u"]],
    ["muxne", ['mux']],
    ["muzga", ['muz']],
    ["na", ['nar']],
    ["nabmi", ['nam']],
    ["na'e", ['nal']],
    ["nakni", ['nak']],
    ["nalci", ["na'i"]],
    ["nalfi", []],
    ["nalfo", []],
    ["nalti", []],
    ["namcu", ['nac', "na'u"]],
    ["namra", []],
    ["nanba", ['nab']],
    ["nanca", ["na'a"]],
    ["nandu", ['nad']],
    ["nanla", []],
    ["nanmu", ['nau']],
    ["nanvi", ['nav']],
    ["narge", ['nag']],
    ["narju", ['naj']],
    ["natfe", ['naf', "na'e"]],
    ["natlo", []],
    ["natmi", ['nat', 'nai']],
    ["natsi", []],
    ["navni", []],
    ["naxle", ['nax', 'xle']],
    ["nazbi", ['naz', 'zbi']],
    ["nazmo", []],
    ["nedlo", []],
    ["nejni", ['nen']],
    ["nelci", ['nel', 'nei']],
    ["nenmu", []],
    ["nenri", ['ner', "ne'i"]],
    ["nerde", []],
    ["ni", ['nil']],
    ["nibli", ['nib', "ni'i"]],
    ["nicfa", ['nif']],
    ["niclu", []],
    ["nicte", ['cte']],
    ["nikle", ['nik']],
    ["nilce", ["ni'e"]],
    ["nimre", []],
    ["ninja", []],
    ["ninmu", ['nim', "ni'u"]],
    ["nirna", ['nir']],
    ["nitcu", ['tcu']],
    ["nivji", ['niv']],
    ["nixli", ['nix', 'xli']],
    ["no", ['non']],
    ["nobli", ['nol', "no'i"]],
    ["no'e", ['nor', "no'e"]],
    ["nonka", ['nok']],
    ["nonmu", []],
    ["nordo", []],
    ["norgo", []],
    ["notci", ['not', 'noi']],
    ["nu", ['nun']],
    ["nudle", []],
    ["nukni", ['nuk']],
    ["nuktu", []],
    ["nulpa", []],
    ["numje", []],
    ["nunmu", ["nu'u"]],
    ["nu'o", ["nu'o"]],
    ["nupre", ['nup', "nu'e"]],
    ["nurma", ['num']],
    ["nusna", []],
    ["nutka", []],
    ["nutko", []],
    ["nutli", ['nul', "nu'i"]],
    ["nuzba", ['nuz']],
    ["nuzlo", []],
    ["pa", ['pav']],
    ["pacna", ["pa'a"]],
    ["pagbu", ['pag', 'pau']],
    ["pagre", ['gre']],
    ["pagzu", []],
    ["pajni", ['pai']],
    ["palci", ['pac']],
    ["palku", ['pak']],
    ["palma", []],
    ["palne", []],
    ["palpi", []],
    ["palta", []],
    ["pambe", []],
    ["pamga", []],
    ["panci", ['pan']],
    ["pandi", ['pad']],
    ["panje", []],
    ["panka", []],
    ["panlo", ["pa'o"]],
    ["panpi", ['pap']],
    ["panra", []],
    ["pante", ['pat']],
    ["panzi", ['paz']],
    ["papri", []],
    ["parbi", ['pab']],
    ["pardu", []],
    ["parji", []],
    ["paska", []],
    ["pastu", ['pas']],
    ["patfu", ['paf', "pa'u"]],
    ["patlu", []],
    ["patxu", ['pax']],
    ["paxra", []],
    ["paznu", []],
    ["pe'a", ['pev']],
    ["pegva", ['peg']],
    ["pelji", ['ple']],
    ["pelxu", ['pel']],
    ["pemci", ['pem']],
    ["penbi", ['peb']],
    ["pencu", ['pec', "pe'u"]],
    ["pendo", ['ped', "pe'o"]],
    ["penka", []],
    ["penki", []],
    ["penmi", ['pen', "pe'i"]],
    ["pensi", ['pes', 'pei']],
    ["pentu", []],
    ["pepsi", []],
    ["perli", ['per']],
    ["pesxu", ['pex']],
    ["petso", ['pet']],
    ["pevna", []],
    ["pezli", ['pez']],
    ["pi", ['piz']],
    ["picti", ['pic']],
    ["pijne", []],
    ["pikci", []],
    ["pikpi", []],
    ["pikta", []],
    ["pilda", []],
    ["pilji", ["pi'i"]],
    ["pilka", ['pil', "pi'a"]],
    ["pilno", ['pli']],
    ["pimlu", ['pim', "pi'u"]],
    ["pinca", []],
    ["pindi", ['pid']],
    ["pinfu", ['pif']],
    ["Pingo", []],
    ["pinji", []],
    ["pinka", ['pik']],
    ["pinsi", ['pis']],
    ["pinta", ['pin']],
    ["pinxe", ['pix']],
    ["pipno", ["pi'o"]],
    ["pirxo", []],
    ["pitsa", []],
    ["pi'u", ['piv']],
    ["pixra", ['pir', 'xra']],
    ["plana", []],
    ["platu", ['pla']],
    ["pleji", ['lej', "le'i"]],
    ["plibu", ['pib']],
    ["plini", []],
    ["plipe", ['pip', "pi'e"]],
    ["plise", []],
    ["plita", ['pit']],
    ["plixa", ['lix']],
    ["pluja", ['luj']],
    ["pluka", ['puk', "pu'a"]],
    ["pluna", []],
    ["pluta", ['lut', "lu'a"]],
    ["pocli", []],
    ["polje", ['plo']],
    ["polno", ['pol']],
    ["pombo", ['pom']],
    ["ponjo", ['pon', "po'o"]],
    ["ponse", ['pos', "po'e"]],
    ["poplu", []],
    ["porno", []],
    ["porpi", ['pop', "po'i"]],
    ["porsi", ['por', 'poi']],
    ["porto", ['pot']],
    ["posko", ['pok']],
    ["praci", []],
    ["prali", ['pal']],
    ["prami", ['pam', "pa'i"]],
    ["prane", ["pa'e"]],
    ["predi", []],
    ["preja", ['pej', "pe'a"]],
    ["premi", []],
    ["prenu", ['pre']],
    ["preri", []],
    ["preti", ['ret', 'rei']],
    ["prije", ['pij']],
    ["prina", ['pri']],
    ["pritu", []],
    ["proga", ['pog']],
    ["proji", []],
    ["prosa", ['ros', "ro'a"]],
    ["pruce", ['ruc', "ru'e"]],
    ["pruni", ['pun']],
    ["pruri", []],
    ["pruxi", ['rux', "ru'i"]],
    ["pu'i", ['pus']],
    ["pulce", ['puc', "pu'e"]],
    ["pulji", []],
    ["pulni", []],
    ["punji", ['puj', "pu'i"]],
    ["punli", ['pul']],
    ["pupsu", ['pup']],
    ["purci", ['pur', 'pru']],
    ["purdi", ['pud']],
    ["purmo", ['pum', "pu'o"]],
    ["purni", []],
    ["pu'u", ['puv']],
    ["puvza", []],
    ["racli", []],
    ["ractu", []],
    ["radno", ["ra'o"]],
    ["rafsi", ['raf']],
    ["ragbi", []],
    ["ragve", ['rav']],
    ["rakle", []],
    ["rakso", []],
    ["raktu", ["ra'u"]],
    ["ralci", ['rac']],
    ["ralju", ['ral']],
    ["ralte", ["ra'e"]],
    ["rance", []],
    ["randa", ['rad']],
    ["rango", ['rag']],
    ["ranji", ["ra'i"]],
    ["ranlu", []],
    ["ranmi", ['ram']],
    ["ransu", []],
    ["ranti", ['ran']],
    ["ranxi", ['rax']],
    ["rapli", ['rap']],
    ["rarna", ['rar']],
    ["ratcu", []],
    ["ratma", []],
    ["ratni", ['rat']],
    ["re", ['rel']],
    ["rebla", ['reb']],
    ["rectu", ['rec', "re'u"]],
    ["reksa", []],
    ["rekto", []],
    ["remna", ['rem', "re'a"]],
    ["renro", ['rer', "re'o"]],
    ["renvi", ['rev', "re'i"]],
    ["respa", ['res']],
    ["rexsa", ['rex']],
    ["ribga", []],
    ["ricfu", ['rif', 'cfu']],
    ["rigni", ['rig']],
    ["rijno", ['rij']],
    ["rikro", []],
    ["rilti", ['ril']],
    ["rimni", ['rim']],
    ["rinci", []],
    ["rindo", []],
    ["rinju", ["ri'u"]],
    ["rinka", ['rik', "ri'a"]],
    ["rinsa", []],
    ["ripto", []],
    ["rirci", []],
    ["rirli", []],
    ["rirni", ['rir']],
    ["rirxe", ["ri'e"]],
    ["rismi", ['ris']],
    ["risna", []],
    ["ritli", ["ri'i"]],
    ["rivbi", ['riv']],
    ["ro", ['rol']],
    ["roi", ['rom', 'roi']],
    ["rokci", ['rok', "ro'i"]],
    ["romge", ['rog']],
    ["romlo", []],
    ["ronci", ['roc']],
    ["ronro", []],
    ["ronsa", []],
    ["ronte", []],
    ["ronti", []],
    ["ropno", ['ron', "ro'o"]],
    ["rorci", ['ror']],
    ["rotsu", ['rot', "ro'u", 'tsu']],
    ["rozgu", ['roz', 'zgu']],
    ["ruble", ['rub', 'ble']],
    ["rucni", []],
    ["rufsu", ['ruf']],
    ["runme", ['rum']],
    ["runta", []],
    ["rupnu", ['rup', "ru'u"]],
    ["rusko", ['ruk', "ru'o"]],
    ["rutni", ['run']],
    ["sabji", ['sab']],
    ["sabnu", []],
    ["sacki", []],
    ["saclu", []],
    ["sacni", []],
    ["sadjo", ['djo']],
    ["sakci", ['sak']],
    ["sakli", ['sal']],
    ["sakta", ['sat']],
    ["salci", ['sla']],
    ["salmo", []],
    ["salni", []],
    ["salpo", ["sa'o"]],
    ["salri", []],
    ["salta", []],
    ["samcu", []],
    ["samlu", []],
    ["sampu", ['sap']],
    ["sanbu", []],
    ["sance", ['sna']],
    ["sanga", ['sag', "sa'a"]],
    ["sanji", ['saj']],
    ["sanli", ["sa'i"]],
    ["sanmi", ['sai']],
    ["sanra", []],
    ["sanso", []],
    ["santa", []],
    ["sarcu", ["sa'u"]],
    ["sarji", ['sra']],
    ["sarlu", []],
    ["sarni", []],
    ["sarxe", ['sax']],
    ["saske", ['ske']],
    ["satci", []],
    ["satre", ["sa'e"]],
    ["savru", ['sav', 'vru']],
    ["sazri", ['saz']],
    ["se", ['sel']],
    ["sefsi", []],
    ["sefta", ['sfe']],
    ["sekre", []],
    ["selci", ['sle']],
    ["selfu", ['sef', "se'u"]],
    ["semto", ['sme']],
    ["senci", ['sec']],
    ["sengi", []],
    ["senpi", ['sen']],
    ["senta", ['set']],
    ["senva", ['sev', 'sne']],
    ["sepli", ['sep', 'sei']],
    ["sepre", []],
    ["serti", ['ser']],
    ["sesre", []],
    ["setca", ["se'a"]],
    ["sevda", []],
    ["sevzi", ['sez', "se'i"]],
    ["sezni", []],
    ["sfani", []],
    ["sfasa", ['sfa']],
    ["sfeno", ["se'o"]],
    ["sfero", []],
    ["sfite", ['sfi']],
    ["sfofa", ['sfo']],
    ["sfopu", ['fop', "fo'u"]],
    ["sfubu", ['sub', "su'u"]],
    ["sibli", []],
    ["siclu", ['sil']],
    ["sicni", ["si'i"]],
    ["sicpi", []],
    ["sidbo", ['sib', "si'o"]],
    ["sidju", ['dju']],
    ["sigda", []],
    ["sigja", ['sig']],
    ["sigma", []],
    ["sikta", []],
    ["silja", []],
    ["silka", ['sik']],
    ["silna", []],
    ["silru", []],
    ["simlu", ['mlu']],
    ["simsa", ['smi']],
    ["simxu", ['sim', "si'u"]],
    ["since", []],
    ["sinma", ["si'a"]],
    ["sinso", []],
    ["sinxa", ['sni']],
    ["si'o", ['siz']],
    ["sipna", ['sip']],
    ["sirji", ['sir']],
    ["sirmu", []],
    ["sirxo", ['six']],
    ["sisku", ['sis']],
    ["sisti", ['sti']],
    ["sitla", []],
    ["sitna", ['sit']],
    ["sivni", ['siv']],
    ["sizgo", []],
    ["skaci", []],
    ["skami", ['sam']],
    ["skano", []],
    ["skapi", ['kap']],
    ["skari", ['ska']],
    ["skibo", []],
    ["skicu", ['ski']],
    ["skifa", []],
    ["skiji", ['sij']],
    ["skina", ['kin']],
    ["skori", ['sko']],
    ["skoto", ['kot', "ko'o"]],
    ["skuba", []],
    ["skudi", []],
    ["skuna", []],
    ["skuro", ["ku'o"]],
    ["slabu", ['sau']],
    ["slaka", []],
    ["slami", []],
    ["slanu", []],
    ["slari", ['sar']],
    ["slasi", ['las']],
    ["sligu", ['lig']],
    ["slilu", ['sli']],
    ["sliri", []],
    ["slovo", ['lov', "lo'o"]],
    ["sluji", ['slu']],
    ["sluni", []],
    ["smacu", []],
    ["smadi", []],
    ["smaji", ['sma']],
    ["smaka", []],
    ["smani", []],
    ["smela", []],
    ["smoka", ['smo']],
    ["smuci", ['muc']],
    ["smuni", ['mun', 'smu']],
    ["smusu", []],
    ["snada", ['sad']],
    ["snafu", []],
    ["snanu", ['nan']],
    ["snavi", []],
    ["snejo", []],
    ["snidu", ['nid']],
    ["sniju", []],
    ["snime", ["si'e"]],
    ["snipa", ['nip']],
    ["snuji", ['nuj']],
    ["snura", ['nur', "nu'a"]],
    ["snuti", ['nut']],
    ["so", ['soz']],
    ["so'a", ['soj']],
    ["sobde", ['sob', "so'e"]],
    ["socni", []],
    ["sodna", []],
    ["sodva", ['sod']],
    ["so'e", ['sop']],
    ["softo", ['sof']],
    ["so'i", ['sor', "so'i"]],
    ["solji", ['slo']],
    ["solri", ['sol']],
    ["sombo", ['som', "so'o"]],
    ["sonci", ['son', 'soi']],
    ["sondu", []],
    ["sonli", []],
    ["so'o", ['sos']],
    ["sorcu", ['soc', 'sro']],
    ["sorgu", ['sog']],
    ["sorni", []],
    ["sorta", []],
    ["so'u", ['sot']],
    ["sovda", ['sov', "so'a"]],
    ["spaji", ['paj']],
    ["spali", []],
    ["spano", ['san']],
    ["spati", ['spa']],
    ["speci", []],
    ["speni", ['spe']],
    ["spero", []],
    ["spisa", ['spi']],
    ["spita", []],
    ["spofu", ['pof', "po'u"]],
    ["spoja", ['poj', "po'a"]],
    ["spuda", ['spu']],
    ["spupi", []],
    ["sputu", ['put', "pu'u"]],
    ["sraji", ['raj']],
    ["sraku", ['rak']],
    ["sralo", []],
    ["srana", ["ra'a"]],
    ["srasu", ['sas']],
    ["srate", []],
    ["srera", ['sre']],
    ["srito", []],
    ["sruma", ["ru'a"]],
    ["sruri", ['rur', 'sru']],
    ["stace", ['sac']],
    ["stagi", []],
    ["staku", ['tak']],
    ["stali", ['sta']],
    ["stani", []],
    ["stapa", ['tap']],
    ["stasu", []],
    ["stati", []],
    ["steba", ['seb']],
    ["steci", ['tec', "te'i"]],
    ["stedu", ['sed']],
    ["stela", ['tel']],
    ["stero", ["te'o"]],
    ["stici", ['sic']],
    ["stidi", ['sid', "ti'i"]],
    ["stika", ['tik']],
    ["stima", []],
    ["stizu", ['tiz']],
    ["stodi", ['sto']],
    ["stori", []],
    ["stuna", ['sun']],
    ["stura", ['tur', "su'a"]],
    ["stuzi", ['tuz', 'stu']],
    ["sucta", ['suc']],
    ["sudga", ['sud']],
    ["su'e", ['sup', "su'e"]],
    ["sufti", ['sfu']],
    ["suksa", ['suk']],
    ["sumji", ['suj']],
    ["sumla", []],
    ["sumne", []],
    ["sumro", []],
    ["sumti", ['sum', "su'i"]],
    ["sunga", ['sug']],
    ["sunla", ['sul']],
    ["su'o", ['suz', "su'o"]],
    ["supso", ['sus']],
    ["surla", ['sur']],
    ["sutra", ['sut']],
    ["su'u", ['suv']],
    ["ta", ['taz']],
    ["tabno", ['tab']],
    ["tabra", []],
    ["tadji", []],
    ["tadni", ['tad']],
    ["tagji", ['tag']],
    ["takni", []],
    ["taksi", []],
    ["talko", []],
    ["talno", []],
    ["talsa", ['tal']],
    ["tamca", []],
    ["tamji", ['taj']],
    ["tamle", []],
    ["tamne", []],
    ["tanbo", ["ta'o"]],
    ["tance", ['tac']],
    ["tanjo", []],
    ["tanko", []],
    ["tanru", ['tau']],
    ["tansi", ['tas']],
    ["tanxe", ['tax', "ta'e"]],
    ["tapla", []],
    ["tarbi", []],
    ["tarci", ['tar']],
    ["tarla", []],
    ["tarmi", ['tam', 'tai']],
    ["tarti", ['tra']],
    ["taske", []],
    ["tasmi", []],
    ["tasta", []],
    ["tatpi", ["ta'i"]],
    ["tatru", ['tat']],
    ["tavla", ['tav', "ta'a"]],
    ["taxfu", ['taf', "ta'u"]],
    ["tcaci", ['cac']],
    ["tcadu", ['tca']],
    ["tcaka", []],
    ["tcame", []],
    ["tcana", []],
    ["tcati", []],
    ["tcaxe", []],
    ["tcema", []],
    ["tcemi", []],
    ["tcena", ['ten']],
    ["tcesa", []],
    ["tcese", []],
    ["tceta", []],
    ["tcica", ['tic']],
    ["tcidu", ['tid']],
    ["tcika", []],
    ["tcila", ['til']],
    ["tcima", ['tim', "ti'a"]],
    ["tcini", []],
    ["tcipi", []],
    ["tcita", []],
    ["tcivi", []],
    ["tcobi", []],
    ["tcone", []],
    ["tcuti", []],
    ["te", ['ter']],
    ["tekla", []],
    ["temci", ['tem', 'tei']],
    ["temse", []],
    ["tende", ["te'e"]],
    ["tendo", []],
    ["tenfa", ['tef']],
    ["tengu", ['teg', "te'u"]],
    ["terdi", ['ted']],
    ["terki", []],
    ["terpa", ['tep', "te'a"]],
    ["terto", ['tet']],
    ["tezda", []],
    ["ti", ['tif']],
    ["tifri", []],
    ["tigni", ['tig']],
    ["tigra", []],
    ["tikpa", ['tip']],
    ["tilju", ['tij']],
    ["timno", []],
    ["tinbe", ['tib']],
    ["tinci", []],
    ["tinri", []],
    ["tinsa", []],
    ["tinto", []],
    ["tipre", []],
    ["tirna", ['tin']],
    ["tirse", ['tir']],
    ["tirxu", []],
    ["tisna", ['tis']],
    ["titla", ['tit']],
    ["tivni", ['tiv']],
    ["tixnu", ['tix', "ti'u"]],
    ["tizva", []],
    ["to'e", ['tol', "to'e"]],
    ["toknu", ['tok']],
    ["tokpo", ['top']],
    ["toldi", ['tod']],
    ["tolfa", []],
    ["tonga", ['tog', "to'a"]],
    ["tonsi", ['tos']],
    ["tonzo", ["to'o"]],
    ["tordu", ['tor', "to'u"]],
    ["torka", []],
    ["torni", ['ton', "to'i"]],
    ["torso", []],
    ["torta", []],
    ["tovla", []],
    ["traji", ['rai']],
    ["trano", []],
    ["trati", []],
    ["trene", ['ren', "re'e"]],
    ["tricu", ['ric']],
    ["triga", []],
    ["trina", ['tri']],
    ["trixe", ['rix', "ti'e"]],
    ["troci", ['toc', 'toi']],
    ["tsaba", []],
    ["tsako", ['tso']],
    ["tsali", ['tsa']],
    ["tsani", ['tan']],
    ["tsapi", []],
    ["tsida", []],
    ["tsiju", ['tsi']],
    ["tsina", ['sin']],
    ["tsuku", []],
    ["tsuli", []],
    ["tu", ['tuf']],
    ["tubnu", ["tu'u"]],
    ["tubra", []],
    ["tugni", ['tug', "tu'i"]],
    ["tujli", ['tuj']],
    ["tulnu", []],
    ["tumla", ['tum', "tu'a"]],
    ["tunba", ['tub']],
    ["tunka", ['tuk']],
    ["tunlo", ['tul', "tu'o"]],
    ["tunta", ['tun']],
    ["tuple", ['tup', "tu'e"]],
    ["turko", []],
    ["turni", ['tru']],
    ["tutci", ['tci']],
    ["tutle", []],
    ["tutra", ['tut']],
    ["va", ['vaz']],
    ["vacri", ['var']],
    ["vajni", ['vaj', 'vai']],
    ["valfa", ['vaf']],
    ["valsi", ['val', 'vla']],
    ["vamgu", []],
    ["vamji", ['vam', "va'i"]],
    ["vamtu", ['vat']],
    ["vanbi", ['vab']],
    ["vanci", ['vac']],
    ["vanju", ['van']],
    ["vasru", ['vas', 'vau']],
    ["vasxu", ['vax', "va'u"]],
    ["ve", ['vel']],
    ["vecnu", ['ven', "ve'u"]],
    ["vedli", ["ve'i"]],
    ["ve'e", ["ve'e"]],
    ["venfu", ['vef']],
    ["vensa", ['ves']],
    ["vente", []],
    ["vepre", []],
    ["verba", ['ver', "ve'a"]],
    ["verjo", []],
    ["vetno", []],
    ["vi", ['viz']],
    ["vibna", ['vib']],
    ["vidni", []],
    ["vidru", ['vir']],
    ["vidvi", []],
    ["vifne", ['vif']],
    ["vikmi", ['vim', "vi'i"]],
    ["viknu", ['vik']],
    ["vilco", []],
    ["vimcu", ['vic', "vi'u"]],
    ["vindu", ['vid']],
    ["vinji", ['vij']],
    ["vinpa", []],
    ["vinta", []],
    ["vipsi", ['vip']],
    ["virme", []],
    ["virnu", ['vri']],
    ["viska", ['vis', "vi'a"]],
    ["vitci", ['vit']],
    ["vitke", ["vi'e"]],
    ["vitno", ["vi'o"]],
    ["vlagi", ['lag']],
    ["vlile", ['vil']],
    ["vlina", []],
    ["vlipa", ['vli']],
    ["vo", ['von']],
    ["vofli", ['vol', 'voi']],
    ["voksa", ['vok', "vo'a"]],
    ["volve", []],
    ["vorme", ['vor', 'vro']],
    ["vraga", ['vra']],
    ["vreji", ['rej', 'vei']],
    ["vreta", ['vre']],
    ["vrici", []],
    ["vrude", ['vud', "vu'e"]],
    ["vrusi", ['vus', "vu'i"]],
    ["vu", ['vuz']],
    ["vubla", ['vul']],
    ["vujnu", ['vuj', "vu'u"]],
    ["vukna", []],
    ["vukro", ['vur', "vu'o"]],
    ["xa", ['xav']],
    ["xabju", ["xa'u"]],
    ["xadba", ['xab']],
    ["xadji", []],
    ["xadni", ['xad']],
    ["xagji", []],
    ["xagri", []],
    ["xajmi", ['xam']],
    ["xaksu", ['xak']],
    ["xakto", []],
    ["xalbo", []],
    ["xalda", []],
    ["xalka", ['xal']],
    ["xalni", []],
    ["xamgu", ['xag', 'xau']],
    ["xampo", ['xap', "xa'o"]],
    ["xamsi", ['xas']],
    ["xance", ['xan', "xa'e"]],
    ["xango", []],
    ["xanka", []],
    ["xanmi", []],
    ["xanri", ['xar']],
    ["xansa", []],
    ["xanto", []],
    ["xarci", ['xac', "xa'i"]],
    ["xarju", ['xaj']],
    ["xarmi", []],
    ["xarnu", []],
    ["xasli", []],
    ["xasne", []],
    ["xatra", ["xa'a"]],
    ["xatsi", ['xat']],
    ["xavli", []],
    ["xaxre", []],
    ["xazdo", ['xaz', 'zdo']],
    ["xe", ['xel']],
    ["xebni", ['xen', 'xei']],
    ["xebro", ['xeb', 'bro']],
    ["xecto", ['xet', 'cto']],
    ["xedja", ['xej', "xe'a"]],
    ["xekce", ['xec', "xe'e"]],
    ["xekri", ['xek', "xe'i"]],
    ["xelso", ['xes']],
    ["xendo", ['xed', "xe'o"]],
    ["xenmu", []],
    ["xenru", ['xer', "xe'u"]],
    ["xerno", []],
    ["xexso", ['xex']],
    ["xexto", []],
    ["xigzo", ['xig']],
    ["xijra", []],
    ["xilva", ['xiv']],
    ["ximta", []],
    ["xindo", ['xin']],
    ["xinmo", ['xim']],
    ["xinro", []],
    ["xinsi", []],
    ["xirma", ['xir', "xi'a"]],
    ["xislu", ['xil', "xi'u"]],
    ["xispo", ['xip']],
    ["xixli", []],
    ["xixnu", []],
    ["xlali", ['xla']],
    ["xlobi", []],
    ["xlura", ['xlu']],
    ["xoltu", []],
    ["xonba", []],
    ["xorbo", []],
    ["xorlo", []],
    ["xotli", ['xol', 'xoi']],
    ["xrabo", ['rab']],
    ["xrani", ['xai']],
    ["xrata", []],
    ["xriso", ['xis', "xi'o"]],
    ["xroma", []],
    ["xrotu", ['xro']],
    ["xruba", ['xub']],
    ["xruki", ['xuk']],
    ["xrula", ['rul']],
    ["xruti", ['xru']],
    ["xudvu", ["xu'u"]],
    ["xugri", []],
    ["xukmi", ['xum', "xu'i"]],
    ["xulta", ['xut']],
    ["xumbe", []],
    ["xunre", ['xun', "xu'e"]],
    ["xurdo", ['xur', "xu'o"]],
    ["xusra", ['xus', "xu'a"]],
    ["xutla", ['xul']],
    ["zabna", ['zan', "za'a"]],
    ["za'i", ['zaz']],
    ["zajba", ['zaj']],
    ["zalvi", ['zal']],
    ["zandi", ['zad']],
    ["zanru", ['zar', 'zau']],
    ["zanxi", []],
    ["za'o", ["za'o"]],
    ["zarci", ['zac', 'zai']],
    ["zargu", ['zag', "za'u"]],
    ["zasni", ['zas']],
    ["zasti", ['zat', "za'i"]],
    ["zbabu", ['bab']],
    ["zbani", []],
    ["zbasu", ['zba']],
    ["zbepi", ['zbe']],
    ["zdani", ['zda']],
    ["zdile", ['zdi']],
    ["ze", ['zel']],
    ["ze'e", ["ze'e"]],
    ["zejvo", []],
    ["zekri", ['zer', 'zei']],
    ["zenba", ['zen', "ze'a"]],
    ["ze'o", ['zev', "ze'o"]],
    ["zepti", ['zep']],
    ["zergi", []],
    ["zetro", ['zet']],
    ["zevla", ['zve']],
    ["zgadi", []],
    ["zgana", ['zga']],
    ["zgike", ["gi'e", 'zgi']],
    ["zguro", []],
    ["zifre", ['zif', "zi'e"]],
    ["zinki", ['zin', "zi'i"]],
    ["zi'o", ['zil']],
    ["zirli", []],
    ["zirpu", ['zir', "zi'u"]],
    ["zivle", ['ziv', 'vle']],
    ["zmadu", ['zma', 'mau']],
    ["zmase", []],
    ["zmico", ['zic']],
    ["zmiku", ['zmi']],
    ["zo'a", ['zon', "zo'a"]],
    ["zo'i", ['zor', "zo'i"]],
    ["zorti", []],
    ["zozno", []],
    ["zubra", []],
    ["zucna", ['zuc', "zu'a"]],
    ["zukte", ['zuk', "zu'e"]],
    ["zulna", []],
    ["zumri", ['zmu']],
    ["zungi", ['zug']],
    ["zunle", ['zul']],
    ["zunti", ['zun', "zu'i"]],
    ["zu'o", ['zum']],
    ["zurja", ['zuj']],
    ["zutse", ['zut', 'tse']],
    ["zvati", ['zva']],
    ["zviki", ['zvi']],
    ["zvomo", ['zvo']],
    ["zvuzu", []],
    ["xi", ['xix']],
    ["zai'e", ['zam']],
    ["gelse", ['ges', "ge'e"]],
    ["je'ebzi", ['jeb']],
    ["mu'umgu", ['mug']],
    ["va'arga", ["va'a"]],
    ["co'ai", ['cox']],
    ["dau", ['duv']],
    ["fei", ['fel']],
    ["ga'ei", ['gel']],
    ["gai", ['gam']],
    ["jau", ['juz']],
    ["ke'ai", ['ked']],
    ["ke'ei", ['keb']],
    ["ke'ei'a", ['kex']],
    ["lai'ai", ['lav']],
    ["sa", ['saf']],
    ["si", ['sif']],
    ["su", ['suf']],
    ["su'ei", ['sem']],
    ["tau'u", ['tux']],
    ["to'ai", ['toz']],
    ["vai", ['vav']],
    ["vo'a", ['vob']],
    ["vo'ai", ['voz']],
    ["xei", ['xem']],
    ["xo'ai", ['xoz']],
    ["xo'ei", ['xon']],
    ["zei'e", ['zex']],
    ["zei'o", ['zes']],
]);

/*
Copyright (c) 2023-2024 latkerlo (https://github.com/latkerlo)
Licensed under the MIT License
*/
class DecompositionError extends Error {
    constructor(message) {
        super(message);
        this.name = "DecompositionError";
    }
}
class InvalidClusterError extends Error {
    constructor(message) {
        super(message);
        this.name = "InvalidClusterError";
    }
}
class NoLujvoFoundError extends Error {
    constructor(message) {
        super(message);
        this.name = "NoLujvoFoundError";
    }
}
class NonLojbanCharacterError extends Error {
    constructor(message) {
        super(message);
        this.name = "NonLojbanCharacterError";
    }
}
class NotBrivlaError extends Error {
    constructor(message) {
        super(message);
        this.name = "NotBrivlaError";
    }
}
class NotZihevlaError extends Error {
    constructor(message) {
        super(message);
        this.name = "NotZihevlaError";
    }
}

/*
Copyright (c) 2020 uakci (https://github.com/uakci)
Licensed under the MIT License

Modified by latkerlo (https://github.com/latkerlo), Copyright (c) 2023-2024
*/
var Tarmi;
(function (Tarmi) {
    Tarmi[Tarmi["Hyphen"] = 0] = "Hyphen";
    Tarmi[Tarmi["CVCCV"] = 1] = "CVCCV";
    Tarmi[Tarmi["CVCC"] = 2] = "CVCC";
    Tarmi[Tarmi["CCVCV"] = 3] = "CCVCV";
    Tarmi[Tarmi["CCVC"] = 4] = "CCVC";
    Tarmi[Tarmi["CVC"] = 5] = "CVC";
    Tarmi[Tarmi["CVhV"] = 6] = "CVhV";
    Tarmi[Tarmi["CCV"] = 7] = "CCV";
    Tarmi[Tarmi["CVV"] = 8] = "CVV";
    Tarmi[Tarmi["OtherRafsi"] = 9] = "OtherRafsi";
})(Tarmi || (Tarmi = {}));
const SONORANT_CONSONANTS = "lmnr";
var BrivlaType;
(function (BrivlaType) {
    BrivlaType["GISMU"] = "GISMU";
    BrivlaType["ZIhEVLA"] = "ZIhEVLA";
    BrivlaType["LUJVO"] = "LUJVO";
    BrivlaType["EXTENDED_LUJVO"] = "EXTENDED_LUJVO";
    BrivlaType["RAFSI"] = "RAFSI";
    BrivlaType["CMEVLA"] = "CMEVLA";
})(BrivlaType || (BrivlaType = {}));
var YHyphenSetting;
(function (YHyphenSetting) {
    YHyphenSetting["STANDARD"] = "STANDARD";
    YHyphenSetting["ALLOW_Y"] = "ALLOW_Y";
    YHyphenSetting["FORCE_Y"] = "FORCE_Y";
})(YHyphenSetting || (YHyphenSetting = {}));
var ConsonantSetting;
(function (ConsonantSetting) {
    ConsonantSetting["CLUSTER"] = "CLUSTER";
    ConsonantSetting["TWO_CONSONANTS"] = "TWO_CONSONANTS";
    ConsonantSetting["ONE_CONSONANT"] = "ONE_CONSONANT";
})(ConsonantSetting || (ConsonantSetting = {}));
const SETTINGS = [
    [YHyphenSetting.STANDARD, YHyphenSetting.ALLOW_Y, YHyphenSetting.FORCE_Y],
    [false, true], // experimental rafsi shapes
    [ConsonantSetting.CLUSTER, ConsonantSetting.TWO_CONSONANTS, ConsonantSetting.ONE_CONSONANT],
    [false, true], // glides are consonants
    [false, true] // mz is a valid cluster
];
/**
 * Returns an iterator that iterates through every possible combination
 * of settings. Only used for testing.
 *
 * @param settings An array of the array of possibilities for each setting.
 * @returns An iterator for each possible combination.
 */
function makeSettingsIterator(settings) {
    let index = 0;
    let possibilities = 1;
    settings.forEach((setting) => {
        possibilities *= setting.length;
    });
    const settingsIterator = {
        next() {
            let result;
            if (index < possibilities) {
                const item = [];
                let base = 1;
                settings.forEach((setting) => {
                    item.push(setting[Math.floor(index / base) % setting.length]);
                    base *= setting.length;
                });
                index += 1;
                result = { value: item, done: false };
                return result;
            }
            return { value: null, done: true };
        },
    };
    return settingsIterator;
}
/**
 * Return True if character is a vowel (aeiou).
 *
 * @param character Some character.
 * @returns True if it is a vowel.
 */
function isVowel(character) {
    return "aeiou".includes(character);
}
/**
 * Return True if character is a consonant (bcdfgjklmnprstvxz).
 *
 * @param character Some character.
 * @returns True if it is a consonant.
 */
function isConsonant(character) {
    return "bcdfgjklmnprstvxz".includes(character);
}
/**
 * Return true if string starts with an on-glide.
 *
 * @param aString String to check.
 * @returns True if string starts with an on-glide.
 */
function isGlide(aString) {
    if (aString.length < 2)
        return false;
    return "iu".includes(aString[0]) && isVowel(aString[1]);
}
/**
 * Return true if string is only lojban characters except y.
 *
 * @param aString Some string.
 * @returns True if it contains only lojban characters except y.
 */
function isOnlyLojbanCharacters(aString) {
    return /^[aeioubcdfgjklmnprstvxz']+$/.test(aString);
}
/**
 * Return true if at least one character is a lojban consonant.
 *
 * @param aString Some string.
 * @returns True if it contains a lojban consonant.
 */
function containsConsonant(aString) {
    for (const character of aString) {
        if (isConsonant(character))
            return true;
    }
    return false;
}
/**
 * Return true if valsi is shaped like CVCCV or CCVCV.
 * Does NOT have to be a valid gismu.
 *
 * @param valsi A word to check.
 * @returns True if valsi is gismu-shaped.
 */
function isGismuShape(valsi) {
    if (!(valsi.length === 5 && isConsonant(valsi[0]) && isConsonant(valsi[3]) && isVowel(valsi[4])))
        return false;
    if (isVowel(valsi[1]) && isConsonant(valsi[2]))
        return true;
    else if (isConsonant(valsi[1]) && isVowel(valsi[2]))
        return true;
    else
        return false;
}
/**
 * Check if valsi is a valid gismu.
 *
 * @param valsi Some word.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns True if valid is a valid gismu.
 */
function isGismu(valsi, allowMZ = false) {
    if (!isGismuShape(valsi))
        return false;
    if (isVowel(valsi[1]))
        return (allowMZ ? MZ_VALID : VALID).includes(valsi.slice(2, 4));
    else
        return INITIAL.includes(valsi.slice(0, 2));
}
/**
 * Split vowel cluster into list of syllables.
 *
 * @param vowels A string of vowels.
 * @returns List of syllables in cluster.
 */
function splitVowelCluster(vowels) {
    function addToResult(newCluster) {
        const newVowels = vowels.slice(0, -newCluster.length);
        if (newCluster[0] === "i" && ["ai", "ei", "oi"].includes(newVowels.slice(-2)))
            throw new DecompositionError("Couldn't decompose: {" + vowelsCopy + "}");
        else if (newCluster[0] === "u" && newVowels.slice(-2) === "au")
            throw new DecompositionError("Couldn't decompose: {" + vowelsCopy + "}");
        result.unshift(newCluster);
    }
    const vowelsCopy = vowels;
    const result = [];
    while (true) {
        if (vowels.length > 3 && FOLLOW_VOWEL_CLUSTERS.includes(vowels.slice(-3))) {
            addToResult(vowels.slice(-3));
            vowels = vowels.slice(0, -3);
        }
        else if (vowels.length > 2 && FOLLOW_VOWEL_CLUSTERS.includes(vowels.slice(-2))) {
            addToResult(vowels.slice(-2));
            vowels = vowels.slice(0, -2);
        }
        else if (START_VOWEL_CLUSTERS.includes(vowels) || FOLLOW_VOWEL_CLUSTERS.includes(vowels)) {
            result.unshift(vowels);
            return result;
        }
        else {
            throw new DecompositionError("Couldn't decompose {" + vowelsCopy + "}");
        }
    }
}
/**
 * Check if consonant cluster can start a zi'evla.
 *
 * @param cluster A consonant cluster.
 * @returns True if valid beginning for zi'evla.
 */
function isZihevlaInitialCluster(cluster) {
    if (cluster.length > 3) {
        return false;
    }
    else if (cluster.length === 3) {
        if (!INITIAL.includes(cluster.slice(0, 2)) || !ZIhEVLA_INITIAL.includes(cluster.slice(1)))
            return false;
    }
    else if (cluster.length == 2) {
        if (!INITIAL.includes(cluster))
            return false;
    }
    return true;
}
/**
 * Check if consonant cluster can be in a zi'evla.
 *
 * @param cluster A consonant cluster.
 * @returns True if valid in zi'evla.
 */
function isZihevlaMiddleCluster(cluster) {
    if (cluster.length === 3) {
        if (SONORANT_CONSONANTS.includes(cluster[1]))
            return true;
        return VALID.includes(cluster.slice(0, 2)) && INITIAL.includes(cluster.slice(1));
    }
    else if (cluster.length < 3) {
        return true; // Pairs are already checked outside this function
    }
    let match;
    // I tried to be smart, but it was too hard, so I used regex (badly)
    if (cluster.slice(-2, -1) === "m" && INITIAL.includes(cluster.slice(-2))) {
        if (isZihevlaInitialCluster(cluster.slice(-3)))
            match = cluster.slice(0, -3).match(/^([bcdfgjklmnprstvxz])?((?:[bcdfgjklmnprstvxz][lmnr])*)?$/);
        else
            match = cluster.slice(0, -2).match(/^([bcdfgjklmnprstvxz])?((?:[bcdfgjklmnprstvxz][lmnr])*)?$/);
    }
    else {
        match = cluster.match(/^([bcdfgjklmnprstvxz])?((?:[bcdfgjklmnprstvxz][lmnr])*)(?:([bcdfgjkpstvxz][bcdfgjklmnprstvxz]?[lmnr]?)|([bcdfgjklmnprstvxz]))$/);
    }
    if (match === null)
        return false;
    // Last part needs to be a cluster that could start a zi'evla
    // iln(sp)i -> YES
    // iln(kp)i -> NO
    // iln(skr)i -> YES
    // iln(tkr)i -> NO
    if (match[match.length - 2] !== undefined && !isZihevlaInitialCluster(match[match.length - 2]))
        return false;
    return true;
}
/**
 * Check if string is a valid CLL rafsi.
 *
 * @param rafsi A string.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns True if string is a valid CLL rafsi.
 */
function isValidRafsi(rafsi, allowMZ = false) {
    const raftai = rafsiTarmi(rafsi);
    if ([Tarmi.CVCCV, Tarmi.CVCC].includes(raftai))
        return (allowMZ ? MZ_VALID : VALID).includes(rafsi.slice(2, 4));
    if ([Tarmi.CCVCV, Tarmi.CCVC, Tarmi.CCV].includes(raftai))
        return INITIAL.includes(rafsi.slice(0, 2));
    return 1 <= raftai && raftai <= 8;
}
/**
 * Get the shape of a rafsi.
 *
 * @param rafsi A rafsi.
 * @returns The rasfi's shape (an int enum).
 */
function rafsiTarmi(rafsi) {
    const rafLen = rafsi.length;
    if (rafLen === 0) {
        return Tarmi.OtherRafsi;
    }
    else if (rafsi === "'y") {
        return Tarmi.Hyphen;
    }
    else if (!isConsonant(rafsi[0]) && rafLen !== 1) {
        return Tarmi.OtherRafsi;
    }
    switch (rafLen) {
        case 1:
            if (isVowel(rafsi))
                return Tarmi.OtherRafsi;
            else
                return Tarmi.Hyphen;
        case 3:
            if (!isVowel(rafsi[2])) {
                if (isVowel(rafsi[1]) && isConsonant(rafsi[2]))
                    return Tarmi.CVC;
            }
            else {
                if (isVowel(rafsi[1]))
                    return Tarmi.CVV;
                else if (isConsonant(rafsi[1]))
                    return Tarmi.CCV;
            }
        case 4:
            if (isVowel(rafsi[1])) {
                if (isVowel(rafsi[3])) {
                    if (rafsi[2] === "'")
                        return Tarmi.CVhV;
                }
                else if (isConsonant(rafsi[2]) && isConsonant(rafsi[3])) {
                    return Tarmi.CVCC;
                }
            }
            else if (isConsonant(rafsi[1]) && isVowel(rafsi[2]) &&
                isConsonant(rafsi[3])) {
                return Tarmi.CCVC;
            }
        case 5:
            if (isGismuShape(rafsi)) {
                if (isVowel(rafsi[2]))
                    return Tarmi.CCVCV;
                else
                    return Tarmi.CVCCV;
            }
    }
    return Tarmi.OtherRafsi;
}
/**
 * Get the rafsi without any initial or final hyphen characters.
 *
 * @param rafsi A rafsi.
 * @returns The rafsi without hyphens.
 */
function stripHyphens(rafsi) {
    return rafsi.replace(/^['y]+|['y]+$/g, "");
}
/**
 * Get the rafsi's shape, removing a final hyphen if necessary.
 *
 * @param rafsi A rafsi.
 * @returns The rasfi's shape (an int enum).
 */
function tarmiIgnoringHyphen(rafsi) {
    return rafsiTarmi(stripHyphens(rafsi));
}

/*
Copyright (c) 2023-2024 latkerlo (https://github.com/latkerlo)
Licensed under the MIT License
*/
/**
 * Convert word to standard lojban form:
 *
 * - Remove initial period
 * - Make lowercase
 * - Convert h -> '
 * - Remove commas
 *
 * @param word A lojban word.
 * @returns The normalised form.
 */
function normalise(word) {
    if (word[0] === ".")
        word = word.slice(1);
    word = word.toLowerCase();
    word = word.replace(/h/g, "'");
    word = word.replace(/,/g, "");
    return word;
}
/**
 * Check if the string is a valid gismu or lujvo.
 *
 * @param aString Some string.
 * @param yHyphens Which y-hyphen rules to use.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns Return true if the string is a valid gismu or lujvo.
 */
function isGismuOrLujvo(aString, { yHyphens = YHyphenSetting.STANDARD, allowMZ = false } = {}) {
    if (aString.length < 5)
        return false;
    if (!isVowel(aString.slice(-1)))
        return false;
    if (isGismu(aString, allowMZ))
        return true;
    try {
        jvokaha(aString, {
            yHyphens: yHyphens,
            allowMZ: allowMZ
        });
    }
    catch (e) {
        if (e instanceof DecompositionError || e instanceof InvalidClusterError)
            return false;
        else
            throw e;
    }
    return true;
}
/**
 * Check if string is not a valid word because a leading CV cmavo
 * would combine to create a lujvo. (slinku'i)
 *
 * @param aString A string.
 * @param yHyphens Which y-hyphen rules to use.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns True if string fails slinku'i test.
 */
function isSlinkuhi(aString, { yHyphens = YHyphenSetting.STANDARD, allowMZ = false } = {}) {
    if (isVowel(aString[0])) {
        // words starting with vowels have an invisible `.` at the start
        return false;
    }
    try {
        jvokaha("to" + aString, { yHyphens: yHyphens, allowMZ: allowMZ });
        return true;
    }
    catch (e) {
        if (e instanceof DecompositionError || e instanceof InvalidClusterError)
            return false;
        else
            throw e;
    }
}
/**
 * Check morphology rules that are specific to zi'evla and
 * experimental rafsi shapes.
 *
 * Caution: May return ZIhEVLA when string is not valid word.
 *
 * @param valsi A string.
 * @param requireZihevla True if rafsi-shapes should raise an Error.
 * @param yHyphens Which y-hyphen rules to use.
 * @param expRafsiShapes True if experimental rafsi shapes are allowed.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns ZIhEVLA or RAFSI if string passes tests.
 */
function checkZihevlaOrRafsi(valsi, { requireZihevla = false, yHyphens = YHyphenSetting.STANDARD, expRafsiShapes = false, allowMZ = false } = {}) {
    const valsiCopy = valsi;
    if (requireZihevla && valsi.length < 4)
        throw new NotZihevlaError("too short to be zi'evla: {" + valsiCopy + "}");
    let chunk = "";
    let pos = 0;
    let numSyllables = 0;
    let clusterPos = null;
    let numConsonants = 0;
    let finalConsonantPos = 0;
    while (valsi.length > 0) {
        if (isConsonant(valsi[0])) {
            while (valsi.length > 0 && isConsonant(valsi[0])) {
                chunk += valsi[0];
                valsi = valsi.slice(1);
            }
            if (chunk.length >= 2 && clusterPos === null) {
                if (numConsonants > 1)
                    throw new NotZihevlaError("too many consonants before first cluster: {" + valsiCopy + "}");
                clusterPos = pos;
            }
            if (numSyllables === 0 && chunk.length >= 2) {
                if (!INITIAL.includes(chunk.slice(0, 2)))
                    throw new NotZihevlaError("invalid word initial: {" + valsiCopy + "}");
            }
            for (let i = 0; i < chunk.length - 1; i++) {
                const cluster = chunk.slice(i, i + 2);
                if (!(allowMZ ? MZ_VALID : VALID).includes(cluster))
                    throw new NotZihevlaError("invalid cluster {" + cluster + "} in word {" + valsiCopy + "}");
            }
            for (let i = 0; i < chunk.length - 2; i++) {
                const cluster = chunk.slice(i, i + 3);
                if (BANNED_TRIPLES.includes(cluster))
                    throw new NotZihevlaError("banned triple {" + cluster + "} in word {" + valsiCopy + "}");
            }
            if (pos === 0) {
                if (!isZihevlaInitialCluster(chunk))
                    throw new NotZihevlaError("invalid zi'evla initial cluster {" + chunk + "} in word {" + valsiCopy + "}");
            }
            else {
                if (!isZihevlaMiddleCluster(chunk))
                    throw new NotZihevlaError("invalid zi'evla middle cluster {" + chunk + "} in word {" + valsiCopy + "}");
            }
            finalConsonantPos = pos;
            numConsonants += chunk.length;
        }
        else if (isVowel(valsi[0])) {
            while (valsi.length > 0 && isVowel(valsi[0])) {
                chunk += valsi[0];
                valsi = valsi.slice(1);
            }
            try {
                let syllables = splitVowelCluster(chunk);
                if (clusterPos === null
                    && valsiCopy[pos - 1] != "'"
                    && syllables.length >= 2
                    && pos + syllables.join("").length == valsiCopy.length) {
                    throw new NotZihevlaError(`{${valsiCopy}} is just a cmavo compound`);
                }
                if (pos != 0 && syllables.length > 0 && FOLLOW_VOWEL_CLUSTERS.includes(syllables[0])) {
                    throw new NotZihevlaError(`{${valsiCopy}} contains a glide after a non-vowel`);
                }
                numSyllables += syllables.length;
            }
            catch (e) {
                if (e instanceof DecompositionError)
                    throw new NotZihevlaError(`{${valsiCopy}} contains a bad vowel sequence`);
                throw e;
            }
        }
        else if (valsi[0] === "'") {
            chunk = "'";
            valsi = valsi.slice(1);
            if (pos < 1 || !isVowel(valsiCopy[pos - 1]))
                throw new NotZihevlaError("' not preceded by vowel");
            if (valsi.length === 0 || !isVowel(valsiCopy[pos + 1]))
                throw new NotZihevlaError("' not followed by vowel");
        }
        else {
            throw new NotZihevlaError("unexpected character {" + valsi[0] + "} in {" + valsiCopy + "}");
        }
        pos += chunk.length;
        chunk = "";
    }
    if (numSyllables < 2 && (requireZihevla || !expRafsiShapes)) {
        throw new NotZihevlaError("too few syllables: {" + valsiCopy + "}");
    }
    else if (numSyllables > 2) {
        if (clusterPos !== null && clusterPos > 0) {
            if (isBrivla(valsiCopy.slice(clusterPos), { yHyphens: yHyphens }))
                throw new NotZihevlaError(`falls apart at cluster: {${valsiCopy.slice(0, clusterPos)}_${valsiCopy.slice(clusterPos)}}`);
            for (let i = 1; i < clusterPos; i++) {
                if (isConsonant(valsiCopy[clusterPos - i]) || isGlide(valsiCopy.slice(clusterPos - i))) {
                    if (isBrivla(valsiCopy.slice(clusterPos - i), { yHyphens: yHyphens }))
                        throw new NotZihevlaError(`falls apart before cluster: {${valsiCopy.slice(0, clusterPos - i)}_${valsiCopy.slice(clusterPos - i)}}`);
                }
            }
        }
    }
    if (clusterPos === null) {
        if (requireZihevla)
            throw new NotZihevlaError(`no cluster: {${valsiCopy}}`);
        if (!isConsonant(valsiCopy[0]) && !expRafsiShapes)
            throw new NotZihevlaError(`not valid rafsi shape: {${valsiCopy}}`);
        if (numConsonants > 1)
            throw new NotZihevlaError(`too many consonants without cluster: {${valsiCopy}}`);
        if (finalConsonantPos > 0)
            throw new NotZihevlaError(`non-initial consonant(s) without cluster: {${valsiCopy}}`);
    }
    else {
        if (!(isVowel(valsiCopy[0]) && isConsonant(valsiCopy[1]))) {
            if (isSlinkuhi(valsiCopy, { yHyphens: yHyphens, allowMZ: allowMZ }))
                throw new NotZihevlaError(`slinku'i: {to,${valsiCopy}}`);
        }
    }
    return clusterPos === null ? BrivlaType.RAFSI : BrivlaType.ZIhEVLA;
}
/**
 * Check if string is a valid lojban brivla.
 *
 * @param valsi A string.
 * @param yHyphens Which y-hyphen rules to use.
 * @param expRafsiShapes True if experimental rafsi shapes are allowed.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns True if string is a valid lojban brivla.
 */
function isBrivla(valsi, { yHyphens = YHyphenSetting.STANDARD, expRafsiShapes = false, consonants = ConsonantSetting.CLUSTER, glides = false, allowMZ = false } = {}) {
    try {
        const bType = analyseBrivla(valsi, { yHyphens, expRafsiShapes, consonants, glides, allowMZ })[0];
        return bType !== BrivlaType.CMEVLA;
    }
    catch (e) {
        if (e instanceof NotBrivlaError)
            return false;
        else
            throw e;
    }
}
/**
 * Tells you the type and decomposition of any brivla or decomposable
 * cmevla.
 * Raises an error for single-unit cmevla because it doesn't check the
 * cmevla morphology rules.
 *
 * @param valsi A string.
 * @param yHyphens Which y-hyphen rules to use.
 * @param expRafsiShapes True if experimental rafsi shapes are allowed.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns The word type and a list of pieces (rafsi + hyphens).
 */
function analyseBrivla(valsi, { yHyphens = YHyphenSetting.STANDARD, expRafsiShapes = false, consonants = ConsonantSetting.CLUSTER, glides = false, allowMZ = false } = {}) {
    valsi = normalise(valsi);
    let isCmevlatai = false;
    if (valsi.length === 0)
        throw new NotBrivlaError("empty string");
    else if (isConsonant(valsi.slice(-1)))
        isCmevlatai = true;
    else if (!isVowel(valsi.slice(-1)))
        throw new NotBrivlaError(`doesn't end in consonant or vowel: {${valsi}}`);
    if (isCmevlatai) {
        if (isGismu(valsi + "a", allowMZ))
            throw new NotBrivlaError(`non-decomposable cmevla: {${valsi}}`);
    }
    else {
        if (isGismu(valsi, allowMZ))
            return [BrivlaType.GISMU, [valsi]];
    }
    try {
        const resultParts = jvokaha(valsi, { yHyphens: yHyphens, consonants: consonants, glides: glides, allowMZ: allowMZ });
        return [isCmevlatai ? BrivlaType.CMEVLA : BrivlaType.LUJVO, resultParts];
    }
    catch (e) {
        if (!(e instanceof DecompositionError || e instanceof InvalidClusterError || e instanceof TypeError))
            throw e;
    }
    if (!(isVowel(valsi[0]) || isConsonant(valsi[0])))
        throw new NotBrivlaError(`doesn't start with vowel or consonant: {${valsi}}`);
    const yParts = valsi.split("y");
    if (yParts.length === 1) {
        if (isCmevlatai)
            throw new NotBrivlaError(`non-decomposable cmevla: {${valsi}}`);
        try {
            checkZihevlaOrRafsi(valsi, { requireZihevla: true, yHyphens: yHyphens, expRafsiShapes: expRafsiShapes, allowMZ: allowMZ });
            return [BrivlaType.ZIhEVLA, [valsi]];
        }
        catch (e) {
            if (e instanceof NotZihevlaError)
                throw new NotBrivlaError(`no hyphens, and not valid zi'evla: {${valsi}}`);
            else
                throw e;
        }
    }
    let resultParts = [];
    let nextHyphen = "";
    let hasCluster = false;
    let isMahortai = true;
    let consonantBeforeBreak = false;
    let numConsonants = 0;
    for (let i = 0; i < yParts.length; i++) {
        if (i !== 0)
            nextHyphen += "y";
        let part = yParts[i];
        let partCopy = part;
        if (part.length === 0)
            throw new NotBrivlaError("double y");
        if (part[0] === "'") {
            part = part.slice(1);
            partCopy = part;
            nextHyphen += "'";
            if (part.length === 0)
                throw new NotBrivlaError("that was only a '");
            let firstCons = [...part].findIndex(c => !isVowel(c));
            let vchunk = firstCons == -1 ? part : part.slice(0, firstCons);
            if (!isVowel(part[0]) || FOLLOW_VOWEL_CLUSTERS.includes(splitVowelCluster(vchunk)[0]))
                throw new NotBrivlaError(`consonant or glide after ': {${part}}`);
        }
        else if (i > 0 && isVowel(part[0]) && !isGlide(part)) {
            throw new NotBrivlaError(`non-glide vowel after y: {${part}}`);
        }
        if (nextHyphen.length > 0) {
            resultParts.push(nextHyphen);
            nextHyphen = "";
        }
        if (rafsiTarmi(part) === Tarmi.CVC) {
            resultParts.push(part);
            consonantBeforeBreak = true;
            numConsonants += 2;
            continue;
        }
        if (i > 0 && (isConsonant(part[0]) || isGlide(part)))
            isMahortai = false;
        if (consonantBeforeBreak && (isConsonant(part[0]) || (glides && isGlide(part))))
            hasCluster = true;
        let canBeRafsi = true;
        let requireCluster = false;
        let didAddA = false;
        let partA = part + "a";
        if (part.slice(-1) === "'") {
            if (yHyphens === YHyphenSetting.STANDARD && !hasCluster && i < yParts.length - 1 && yParts[i + 1][0] !== "'")
                requireCluster = true;
            part = part.slice(0, -1);
            partCopy = part;
            nextHyphen += "'";
            if (!isVowel(part.slice(-1)))
                throw new NotBrivlaError(`non-vowel before ': {${part}}`);
        }
        else if (i < yParts.length - 1 || isCmevlatai) {
            if (isVowel(part.slice(-1)))
                canBeRafsi = false;
            part = partA;
            didAddA = true;
            requireCluster = true;
        }
        let didKaha = false;
        if (canBeRafsi) {
            bastryvla_test: if (!/'a$/.test(partA) && !isGismu(partA.slice(-5), allowMZ)) {
                let decomp;
                try {
                    decomp = analyseBrivla(partA, { yHyphens: yHyphens, allowMZ: allowMZ });
                }
                catch (e) {
                    break bastryvla_test;
                }
                if (decomp[0] == BrivlaType.LUJVO)
                    throw new NotBrivlaError(`{${partA}} is a lujvo`);
            }
            let foundParts = [part];
            try {
                foundParts = jvokaha2(partCopy, { yHyphens: yHyphens, allowMZ: allowMZ });
                if (foundParts.length < 2 && !isValidRafsi(foundParts[0], allowMZ = allowMZ))
                    throw new NotBrivlaError(`invalid rafsi: {${foundParts[0]}}`);
                resultParts = resultParts.concat(foundParts);
                didKaha = true;
            }
            catch (e) {
                if (!(e instanceof DecompositionError || e instanceof InvalidClusterError || e instanceof TypeError))
                    throw e;
            }
            foundParts.forEach((partPart) => {
                const raftai = rafsiTarmi(partPart);
                if ([Tarmi.CVV, Tarmi.CVhV].includes(raftai)) {
                    numConsonants += 1;
                }
                else if (raftai !== Tarmi.OtherRafsi) {
                    numConsonants += 2;
                    hasCluster = true;
                }
            });
        }
        if (didKaha) {
            if ([Tarmi.CVV, Tarmi.CVhV].includes(rafsiTarmi(part))) {
                if (!isCmevlatai
                    && requireCluster && !hasCluster
                    && (yHyphens === YHyphenSetting.STANDARD
                        || !(i === yParts.length - 2 && [Tarmi.CVV, Tarmi.CCV].includes(rafsiTarmi(yParts[1]))))) {
                    throw new NotBrivlaError("falls off because y");
                }
            }
            if (i === 0) {
                let toPart = "";
                let smabruPart = "";
                if (rafsiTarmi(part.slice(0, 4)) === Tarmi.CVhV) {
                    toPart = part.slice(0, 4);
                    smabruPart = part.slice(4);
                }
                else if (rafsiTarmi(part.slice(0, 3)) === Tarmi.CVV) {
                    toPart = part.slice(0, 3);
                    smabruPart = part.slice(3);
                }
                else if (isConsonant(part[0]) && isVowel(part[1])) {
                    toPart = part.slice(0, 2);
                    smabruPart = part.slice(2);
                }
                if (smabruPart.length > 0) {
                    if (didAddA)
                        smabruPart = smabruPart.slice(0, -1);
                    else
                        smabruPart = stripHyphens(smabruPart);
                    if (isValidRafsi(smabruPart) && !(rafsiTarmi(smabruPart) == Tarmi.CCV && yParts[i].slice(toPart.length)[3] == "'"))
                        throw new NotBrivlaError("tosmabru");
                    try {
                        jvokaha(smabruPart, { yHyphens: yHyphens, allowMZ: allowMZ });
                        throw new NotBrivlaError("tosmabru");
                    }
                    catch (e) {
                        if (!(e instanceof DecompositionError || e instanceof InvalidClusterError || e instanceof TypeError))
                            throw e;
                    }
                }
            }
        }
        else {
            const requireZihevla = requireCluster || !expRafsiShapes;
            let shapeType;
            try {
                shapeType = checkZihevlaOrRafsi(part, {
                    requireZihevla: requireZihevla,
                    yHyphens: yHyphens,
                    expRafsiShapes: expRafsiShapes,
                    allowMZ: allowMZ
                });
            }
            catch (e) {
                if (e instanceof NotZihevlaError)
                    throw new NotBrivlaError(e.message);
                else
                    throw e;
            }
            if (shapeType == BrivlaType.ZIhEVLA) {
                if (didAddA) {
                    try {
                        jvokaha2(part, { yHyphens: yHyphens, allowMZ: allowMZ });
                        throw new NotBrivlaError(`zi'evla is a lujvo: {${partCopy},a}`);
                    }
                    catch (e) {
                        if (!(e instanceof DecompositionError || e instanceof InvalidClusterError))
                            throw e;
                    }
                }
                hasCluster = true;
            }
            if (isConsonant(part[0]) || (glides && isGlide(part)))
                numConsonants += 1;
            resultParts.push(partCopy);
        }
        consonantBeforeBreak = false;
    }
    if (!hasCluster && !isCmevlatai) {
        if (consonants === ConsonantSetting.CLUSTER)
            throw new NotBrivlaError("no clusters");
        else if (consonants === ConsonantSetting.TWO_CONSONANTS && numConsonants < 2)
            throw new NotBrivlaError("not enough consonants");
        else if (consonants === ConsonantSetting.ONE_CONSONANT && numConsonants < 1)
            throw new NotBrivlaError("not enough consonants");
        else if (isMahortai)
            throw new NotBrivlaError("cmavo shaped or maybe multiple cmavo shaped");
    }
    if (!(isVowel(valsi[0]) && (isConsonant(valsi[1]) || valsi[1] == "y"))) {
        if (isSlinkuhi(valsi, { yHyphens: yHyphens, allowMZ: allowMZ }))
            throw new NotBrivlaError(`slinku'i: {to,${valsi}}`);
    }
    return [isCmevlatai ? BrivlaType.CMEVLA : BrivlaType.EXTENDED_LUJVO, resultParts];
}
/**
 * Create a list of start and end indices for each rafsi in a list of rafsi
 * and hyphens (a word split into its components).
 *
 * Example:
 * ["tcan", "y", "ja'a"] ->
 * [(0, 4), (5, 9)]
 *
 * @param rafsiList List of rafsi and hyphens (a decomposed word).
 * @returns List of start and end indices for non-hyphen components.
 */
function getRafsiIndices(rafsiList) {
    let position = 0;
    const indexList = [];
    rafsiList.forEach((piece) => {
        if (!HYPHENS.includes(piece))
            indexList.push([position, position + piece.length]);
        position += piece.length;
    });
    return indexList;
}

/*
Copyright (c) 2023 Toni Brown (https://codeberg.org/tb148)
Licensed under the Apache License, Version 2.0

Modified by latkerlo (https://github.com/latkerlo), Copyright (c) 2023-2024
*/
var TosyType;
(function (TosyType) {
    TosyType[TosyType["Tosynone"] = 0] = "Tosynone";
    TosyType[TosyType["Tosmabru"] = 1] = "Tosmabru";
    TosyType[TosyType["Tosyhuhu"] = 2] = "Tosyhuhu";
})(TosyType || (TosyType = {}));
/**
 * Calculate the lujvo score for a rafsi.
 *
 * @param rafsi A rafsi, possibly including a hyphen.
 * @returns The lujvo score for the rafsi (+hyphen).
 */
function score(rafsi) {
    let tarmiScore = tarmiIgnoringHyphen(rafsi);
    if (tarmiScore == Tarmi.OtherRafsi)
        tarmiScore = 0;
    return (1000 * rafsi.length
        + 100 * (rafsi.match(/y/g) || []).length
        - 10 * tarmiScore
        - (rafsi.match(/[aeiou]/g) || []).length);
}
function tiebreak(lujvo) {
    return +(rafsiTarmi(lujvo.slice(0, 3)) == Tarmi.CVV && [Tarmi.CCV, Tarmi.CCVC, Tarmi.CVC, Tarmi.CVCC].includes(rafsiTarmi(lujvo.slice(3))));
}
/**
 * Create a cleaned-up list of tanru components from a string or list.
 *
 * @param tanru A tanru string or list.
 * @returns A list of normalised tanru components.
 */
function processTanru(tanru) {
    let valsiList;
    if (typeof tanru === 'string')
        valsiList = tanru.trim().split(/\s+/);
    else if (Array.isArray(tanru))
        valsiList = tanru;
    else
        throw new TypeError(`Cannot make lujvo from type ${typeof (tanru)}`);
    valsiList = valsiList.map(normalise);
    return valsiList;
}
/**
 * Create list of possible rafsi + hyphen forms for a rafsi.
 *
 * @param rafsi The rafsi to use.
 * @param rType The rafsi's form.
 * @param isFirst True if the rafsi is the first tanru component.
 * @param isLast True if the rafsi is the last tanru component.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @returns List of possibly rafsi+hyphen forms.
 */
function getRafsiForRafsi(rafsi, rType, isFirst, isLast, consonants, // TODO: defaults?
glides) {
    const result = [];
    if (!isFirst && isVowel(rafsi[0]) && !isGlide(rafsi))
        rafsi = "'" + rafsi;
    if (["SHORT BRIVLA", Tarmi.CCVC, Tarmi.CVCC].includes(rType)) {
        if (!isLast)
            result.push([rafsi + "y", 2]);
        else if (!isVowel(rafsi.slice(-1)))
            result.push([rafsi, 2]);
    }
    else if (["LONG BRIVLA", Tarmi.CCVCV, Tarmi.CVCCV].includes(rType)) {
        if (isLast)
            result.push([rafsi, 2]);
        else
            result.push([rafsi + "'y", 2]);
    }
    else if (rType === "EXPERIMENTAL RAFSI") {
        let numConsonants = 0;
        if (consonants !== ConsonantSetting.CLUSTER && (isConsonant(rafsi[0]) || (glides && isGlide(rafsi))))
            numConsonants = 1;
        if (isLast)
            result.push([rafsi, numConsonants]);
        else if (!isFirst)
            result.push([rafsi + "'y", numConsonants]);
        else
            result.push([rafsi + "'", numConsonants]);
    }
    else if (rType === Tarmi.CVV || rType === Tarmi.CVhV) {
        const numConsonants = consonants === ConsonantSetting.CLUSTER ? 0 : 1;
        if (isFirst)
            result.push([rafsi + "'", numConsonants]);
        else if (!isLast)
            result.push([rafsi + "'y", numConsonants]);
        result.push([rafsi, numConsonants]);
    }
    else if (rType === Tarmi.CCV) {
        result.push([rafsi, 2]);
        result.push([rafsi + "'y", 2]);
    }
    else if (rType === Tarmi.CVC) {
        result.push([rafsi, 2]);
        if (!isLast)
            result.push([rafsi + "y", 2]);
    }
    else {
        throw Error(`Unrecognised rafsi type: ${rType}`);
    }
    return result;
}
/**
 * Create list of rafsi lists for each valsi in valsi_list.
 *
 * @param valsiList List of valsi to find rafsi for.
 * @param yHyphens Which y-hyphen rules to use.
 * @param expRafsiShapes True if experimental rafsi shapes are allowed.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns List of rafsi lists.
 */
function getRafsiListList(valsiList, { yHyphens = YHyphenSetting.STANDARD, expRafsiShapes = false, consonants = ConsonantSetting.CLUSTER, glides = false, allowMZ = false } = {}) {
    const listOfRafsiLists = [];
    for (let [i, valsi] of valsiList.entries()) {
        let rafsiList = [];
        const isFirst = i === 0;
        const isLast = i === valsiList.length - 1;
        if (valsi.slice(-1) === "-") {
            const isShortBrivla = valsi[0] !== "-";
            valsi = valsi.replace(/^\-+|\-+$/g, '');
            if (!isOnlyLojbanCharacters(valsi))
                throw new NonLojbanCharacterError("Non-lojban character in {" + valsi + "}");
            if (valsi.slice(-1) === "'")
                throw new NonLojbanCharacterError("Rafsi cannot end with ': {" + valsi + "}");
            if (isShortBrivla) {
                let bType;
                try {
                    [bType,] = analyseBrivla(valsi + "a", {
                        yHyphens: yHyphens,
                        expRafsiShapes: expRafsiShapes,
                        allowMZ: allowMZ
                    });
                }
                catch (e) {
                    if (e instanceof NotBrivlaError)
                        throw new NoLujvoFoundError(`rafsi + a is not a brivla: {${valsi}}`);
                    else
                        throw e;
                }
                if (![BrivlaType.ZIhEVLA, BrivlaType.GISMU].includes(bType))
                    throw new NoLujvoFoundError(`rafsi + a is not a gismu or zi'evla: {${valsi}}`);
                if (valsi.length >= 6 && isConsonant(valsi.slice(-1))) {
                    let doesDecompose = true;
                    try {
                        jvokaha2(valsi, { yHyphens: yHyphens, allowMZ: allowMZ });
                    }
                    catch (e) {
                        if (e instanceof DecompositionError || e instanceof InvalidClusterError)
                            doesDecompose = false; // TODO: missing IndexError
                        else
                            throw e;
                    }
                    if (doesDecompose)
                        throw new NoLujvoFoundError(`short zi'evla rafsi falls apart: {${valsi}}`);
                }
                rafsiList = rafsiList.concat(getRafsiForRafsi(valsi, "SHORT BRIVLA", isFirst, isLast, consonants, glides));
            }
            else {
                const raftai = rafsiTarmi(valsi);
                if (raftai === Tarmi.OtherRafsi) {
                    let zihevlaOrRafsi;
                    try {
                        const [bType,] = analyseBrivla(valsi, {
                            yHyphens: yHyphens,
                            expRafsiShapes: expRafsiShapes,
                            allowMZ: allowMZ
                        });
                        if (bType === BrivlaType.ZIhEVLA)
                            zihevlaOrRafsi = BrivlaType.ZIhEVLA;
                    }
                    catch (e) {
                        if (!(e instanceof NotBrivlaError))
                            throw e;
                        if (expRafsiShapes) {
                            try {
                                const shape = checkZihevlaOrRafsi(valsi, {
                                    yHyphens: yHyphens,
                                    expRafsiShapes: expRafsiShapes,
                                    allowMZ: allowMZ
                                });
                                if (shape === BrivlaType.RAFSI)
                                    zihevlaOrRafsi = BrivlaType.RAFSI;
                            }
                            catch (e) {
                                if (e instanceof NotZihevlaError)
                                    throw new NoLujvoFoundError(`Not a valid rafsi shape: -${valsi}-`);
                                else
                                    throw e;
                            }
                        }
                    }
                    if (zihevlaOrRafsi === undefined)
                        throw new NotZihevlaError(`Not a valid rafsi or zi'evla shape: -${valsi}-`);
                    const rType = zihevlaOrRafsi === BrivlaType.ZIhEVLA ? "LONG BRIVLA" : "EXPERIMENTAL RAFSI";
                    rafsiList = rafsiList.concat(getRafsiForRafsi(valsi, rType, isFirst, isLast, consonants, glides));
                }
                else {
                    if (!isValidRafsi(valsi, allowMZ = allowMZ))
                        throw new InvalidClusterError("Invalid cluster in rafsi: -{" + valsi + "}-");
                    rafsiList = rafsiList.concat(getRafsiForRafsi(valsi, raftai, isFirst, isLast, consonants, glides));
                }
            }
        }
        else {
            if (!isOnlyLojbanCharacters(valsi))
                throw new NonLojbanCharacterError("Non-lojban character in {" + valsi + "}");
            const shortRafsiList = RAFSI_LIST.get(valsi);
            if (shortRafsiList !== undefined) {
                shortRafsiList.forEach(shortRafsi => {
                    const raftai = rafsiTarmi(shortRafsi);
                    if (raftai === Tarmi.OtherRafsi && !expRafsiShapes)
                        return;
                    rafsiList = rafsiList.concat(getRafsiForRafsi(shortRafsi, raftai, isFirst, isLast, consonants, glides));
                });
            }
            let bType;
            try {
                bType = analyseBrivla(valsi, {
                    yHyphens: yHyphens,
                    expRafsiShapes: expRafsiShapes,
                    allowMZ: allowMZ
                })[0];
            }
            catch (e) {
                if (!(e instanceof NotBrivlaError))
                    throw e;
            }
            if (bType === BrivlaType.GISMU)
                rafsiList = rafsiList.concat(getRafsiForRafsi(valsi.slice(0, -1), "SHORT BRIVLA", isFirst, isLast, consonants, glides));
            if (bType === BrivlaType.GISMU || bType === BrivlaType.ZIhEVLA)
                rafsiList = rafsiList.concat(getRafsiForRafsi(valsi, "LONG BRIVLA", isFirst, isLast, consonants, glides));
        }
        listOfRafsiLists.push(rafsiList);
    }
    return listOfRafsiLists;
}
/**
 * Add one rafsi to the end of the current lujvo (if possible) and
 * calculate the score.
 *
 * @param lujvo The current working lujvo.
 * @param rafsi The rafsi to add.
 * @param lujvoConsonants Number of consonants in the lujvo.
 * @param rafsiConsonants Number of consonants in the rafsi.
 * @param lujvoScore Current score of the lujvo.
 * @param indexList List of rafsi start/end indices.
 * @param tosmabruType Which way the lujvo could still fall apart.
 * @param generateCmevla True if final result should end in
    consonant.
 * @param tanruLen Number of components in the tanru.
 * @param yHyphens Which y-hyphen rules to use.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns Final tosmabru_type, num_consonants, score, and lujvo.
 */
function combine(lujvo, rafsi, lujvoConsonants, rafsiConsonants, lujvoScore, indexList, tosmabruType, generateCmevla, tanruLen = 0, yHyphens = YHyphenSetting.STANDARD, consonants = ConsonantSetting.CLUSTER, glides = false, allowMZ = false) {
    const lujvoFinal = lujvo.slice(-1);
    const rafsiInitial = rafsi[0];
    if (isConsonant(lujvoFinal)
        && isConsonant(rafsiInitial)
        && !(allowMZ ? MZ_VALID : VALID).includes(lujvoFinal + rafsiInitial)) {
        return null;
    }
    if (BANNED_TRIPLES.includes(lujvoFinal + rafsi.slice(0, 2))) {
        return null;
    }
    const raftai1 = tarmiIgnoringHyphen(rafsi);
    if (!"y'".includes(lujvoFinal) && raftai1 === Tarmi.OtherRafsi)
        return null;
    let prulamrafsi = lujvo.slice(indexList.slice(-1)[0][0], indexList.slice(-1)[0][1]);
    if ([Tarmi.CVV, Tarmi.CVC].includes(rafsiTarmi(prulamrafsi))
        && /^[aeiou']+$/.test(rafsi)
        && (rafsi[0] == "'"
            || isGlide(rafsi) && !glides && consonants == ConsonantSetting.CLUSTER))
        return null;
    let hyphen = "";
    if (lujvoFinal === "'") {
        if (rafsiInitial === "'" || yHyphens !== YHyphenSetting.STANDARD)
            hyphen = "y";
        else
            return null;
    }
    else if (lujvo.length == 5 && rafsiTarmi(lujvo.slice(0, 3)) == Tarmi.CCV && lujvo.slice(3) == "'y") {
        return null;
    }
    else if (lujvo.length <= 5 && !generateCmevla) {
        const raftai0 = tarmiIgnoringHyphen(lujvo);
        if ([Tarmi.CVhV, Tarmi.CVV].includes(raftai0)) {
            if (yHyphens === YHyphenSetting.FORCE_Y)
                hyphen = "'y";
            else if (rafsiInitial === "r")
                hyphen = "n";
            else
                hyphen = "r";
        }
        if (tanruLen === 2 && raftai1 === Tarmi.CCV)
            hyphen = "";
    }
    if (tosmabruType === TosyType.Tosmabru) {
        if (!INITIAL.includes(lujvoFinal + rafsiInitial)) {
            tosmabruType = TosyType.Tosynone;
        }
        else if (raftai1 === Tarmi.CVCCV) {
            if (INITIAL.includes(rafsi.slice(2, 4))) {
                return null;
            }
            tosmabruType = TosyType.Tosynone;
        }
        else if (raftai1 === Tarmi.CVC) {
            if (rafsi.slice(-1) === "y") {
                return null;
            }
        }
        else {
            tosmabruType = TosyType.Tosynone;
        }
    }
    else if (tosmabruType === TosyType.Tosyhuhu) {
        if (rafsiInitial !== "'" || containsConsonant(rafsi))
            tosmabruType = TosyType.Tosynone;
    }
    const rafsiStart = lujvo.length + hyphen.length + (rafsi[0] === "'" ? 1 : 0);
    const rafsiEnd = rafsiStart + stripHyphens(rafsi).length;
    indexList = indexList.concat([[rafsiStart, rafsiEnd]]);
    let newConsonants = rafsiConsonants;
    if (hyphen.length > 0 && "nr".includes(hyphen)) {
        newConsonants = 2;
    }
    else if (consonants == ConsonantSetting.CLUSTER) {
        if (rafsiConsonants !== 2) {
            let i = lujvo.length - 1;
            while ("'y".includes(lujvo[i]))
                i -= 1;
            let j = 0;
            while (rafsi[j] === "'")
                j += 1;
            if (isConsonant(lujvo[i]) && (isConsonant(rafsi[j]) || (glides && isGlide(rafsi.slice(j)))))
                newConsonants = 2;
            else
                newConsonants = 0;
        }
    }
    let totalConsonants = Math.min(2, lujvoConsonants + newConsonants);
    if (consonants === ConsonantSetting.ONE_CONSONANT && totalConsonants > 0)
        totalConsonants = 2;
    return [
        tosmabruType,
        totalConsonants,
        lujvoScore + score(hyphen) + score(rafsi) - tiebreak(lujvo + hyphen + rafsi),
        lujvo + hyphen + rafsi,
        indexList
    ];
}
/**
 * Add the candidate to current_best if it is the best.
 *
 * @param candidate The new candidate lujvo.
 * @param currentBest The list of existing best candidates for each
    combination of tosmabru type and number of consonants.
 */
function updateCurrentBest(candidate, currentBest) {
    if (candidate == null)
        return;
    const [tosmabruType, numConsonants, resScore, resLujvo, resIndexList] = candidate;
    const lujvoFinal = resLujvo.slice(-1);
    if (!currentBest[tosmabruType][numConsonants].has(lujvoFinal) ||
        currentBest[tosmabruType][numConsonants].get(lujvoFinal)[1] > resScore) {
        currentBest[tosmabruType][numConsonants].set(lujvoFinal, [resLujvo, resScore, resIndexList]);
    }
}
/**
 * Create the best lujvo for the given tanru (normalised list). Also get its
 * score and rafsi index list.
 *
 * @param valsiList A pre-normalised list of tanru component strings.
 * @param generateCmevla True if result should end in a consonant.
 * @param yHyphens Which y-hyphen rules to use.
 * @param expRafsiShapes True if experimental rafsi shapes are allowed.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns The best lujvo, its score, and list of rafsi start/end indices.
 */
function getLujvoFromList(valsiList, { generateCmevla = false, yHyphens = YHyphenSetting.STANDARD, expRafsiShapes = false, consonants = ConsonantSetting.CLUSTER, glides = false, allowMZ = false } = {}) {
    const rafsiListList = getRafsiListList(valsiList, { yHyphens, expRafsiShapes, consonants, glides, allowMZ });
    let currentBest = [[new Map(), new Map(), new Map()], [new Map(), new Map(), new Map()], [new Map(), new Map(), new Map()]];
    rafsiListList[0].forEach((rafsi0) => {
        rafsiListList[1].forEach((rafsi1) => {
            let tosmabruType = TosyType.Tosynone;
            if (tarmiIgnoringHyphen(rafsi0[0]) === Tarmi.CVC && !generateCmevla)
                tosmabruType = rafsi0[0].slice(-1) === "y" ? TosyType.Tosyhuhu : TosyType.Tosmabru;
            const result = combine(rafsi0[0], rafsi1[0], rafsi0[1], // TODO: Bring back numConsonants. This is confusing.
            rafsi1[1], score(rafsi0[0]), [[0, stripHyphens(rafsi0[0]).length]], tosmabruType, generateCmevla, rafsiListList.length, yHyphens = yHyphens, consonants = consonants, glides = glides, allowMZ = allowMZ);
            updateCurrentBest(result, currentBest);
        });
    });
    let previousBest = currentBest;
    rafsiListList.slice(2).forEach((rafsiList) => {
        currentBest = [[new Map(), new Map(), new Map()], [new Map(), new Map(), new Map()], [new Map(), new Map(), new Map()]];
        ;
        rafsiList.forEach((rafsi) => {
            for (let tosmabruType = 0; tosmabruType < 3; tosmabruType++) {
                for (let numConsonants = 0; numConsonants < 3; numConsonants++) {
                    previousBest[tosmabruType][numConsonants].forEach((lujvoAndScore, _) => {
                        const result = combine(lujvoAndScore[0], rafsi[0], numConsonants, rafsi[1], lujvoAndScore[1], lujvoAndScore[2], tosmabruType, generateCmevla, rafsiListList.length, yHyphens = yHyphens, consonants = consonants, glides = glides, allowMZ = allowMZ);
                        updateCurrentBest(result, currentBest);
                    });
                }
            }
        });
        previousBest = currentBest;
    });
    let bestLujvo = "";
    let bestScore = 10 ** 100;
    let bestIndexList = [];
    previousBest[0][2].forEach((lujvoAndScore, lerfu) => {
        if ((isVowel(lerfu) && !generateCmevla)
            || (isConsonant(lerfu) && generateCmevla)) {
            if (lujvoAndScore[1] < bestScore)
                [bestLujvo, bestScore, bestIndexList] = lujvoAndScore;
        }
    });
    if (bestLujvo === "")
        throw new NoLujvoFoundError("No lujvo found for {" + valsiList.join(" ") + "}");
    if (!generateCmevla && isSlinkuhi(bestLujvo, { yHyphens, allowMZ }))
        throw new NoLujvoFoundError(`{${valsiList.join(" ")}} can't be turned into a lujvo because it would produce a slinku'i, {${bestLujvo}}`);
    return [bestLujvo, bestScore, bestIndexList];
}
/**
 * Create the best lujvo for the given tanru (string or list). Also get its
 * score and rafsi index list.
 *
 * @param tanru A tanru in string or list form.
 * @param generateCmevla True if result should end in a consonant.
 * @param yHyphens Which y-hyphen rules to use.
 * @param expRafsiShapes True if experimental rafsi shapes are allowed.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns The best lujvo, its score, and list of rafsi start/end indices.
 */
function getLujvoWithAnalytics(tanru, { generateCmevla = false, yHyphens = YHyphenSetting.STANDARD, expRafsiShapes = false, consonants = ConsonantSetting.CLUSTER, glides = false, allowMZ = false } = {}) {
    return getLujvoFromList(processTanru(tanru), {
        generateCmevla,
        yHyphens,
        expRafsiShapes,
        consonants,
        glides,
        allowMZ
    });
}
/**
 * Create the best lujvo for the given tanru (string or list).
 *
 * @param tanru A tanru in string or list form.
 * @param generateCmevla True if result should end in a consonant.
 * @param yHyphens Which y-hyphen rules to use.
 * @param expRafsiShapes True if experimental rafsi shapes are allowed.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns The best lujvo.
 */
function getLujvo(tanru, { generateCmevla = false, yHyphens = YHyphenSetting.STANDARD, expRafsiShapes = false, consonants = ConsonantSetting.CLUSTER, glides = false, allowMZ = false } = {}) {
    return getLujvoFromList(processTanru(tanru), {
        generateCmevla,
        yHyphens,
        expRafsiShapes,
        consonants,
        glides,
        allowMZ
    })[0];
}

/*
Copyright (c) 2021 sozysozbot (https://github.com/sozysozbot)
Licensed under the MIT License

Modified by latkerlo (https://github.com/latkerlo), Copyright (c) 2023-2024
*/
/**
 * Return the selrafsi for a given rafsi, if one exists.
 * Otherwise, null is returned.
 *
 * @param rafsi The rafsi to search for.
 * @returns The corresponding selrafsi, if applicable, otherwise None.
 */
function searchSelrafsiFromRafsi(rafsi) {
    if (rafsi !== "brod" && rafsi.length === 4 && !rafsi.includes("'")) { // 4-letter rafsi
        for (let u = 0; u < 5; u++) {
            const gismuCandid = rafsi + "aeiou"[u];
            if (RAFSI_LIST.has(gismuCandid))
                return gismuCandid;
        }
    }
    for (const [valsi, rafsi_list] of RAFSI_LIST.entries()) {
        if (rafsi_list.includes(rafsi))
            return valsi;
    }
    return null;
}
/**
 * Create a list of selrafsi and formatted rafsi from a list of rafsi.
 *
 * Example:
 * ["lat", "mot", "kelr", "y", "kerlo"] ->
 * ["mlatu", "-mot-", "kelr-", "kerlo"]
 *
 * @param rafsiList List of rafsi and hyphens (a decomposed word).
 * @param yHyphens Which y-hyphen rules to use.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns List of selrafsi and formatted rafsi.
 */
function selrafsiListFromRafsiList(rafsiList, { yHyphens = YHyphenSetting.STANDARD, allowMZ = false } = {}) {
    const result = rafsiList.map((rafsi) => HYPHENS.includes(rafsi) ? "" : rafsi);
    const selrafsiList = result.map((rafsi) => searchSelrafsiFromRafsi(rafsi));
    for (let i = 0; i < result.length; i++) {
        if (result[i].length === 0)
            continue;
        if (selrafsiList[i] !== null)
            result[i] = selrafsiList[i];
        else if (i < rafsiList.length - 2 && rafsiList[i + 1][0] === "y" && isBrivla(result[i] + "a", { yHyphens: yHyphens, allowMZ: allowMZ }))
            result[i] = result[i] + "-";
        else if (isBrivla(result[i], { yHyphens: yHyphens, allowMZ: allowMZ })) { }
        else if (i === rafsiList.length - 1 && isBrivla(result[i] + "a", { yHyphens: yHyphens, allowMZ: allowMZ }))
            result[i] = result[i] + "-";
        else
            result[i] = "-" + result[i] + "-";
    }
    return result.filter((rafsi) => rafsi.length > 0);
}
/**
 * Check if corr and other represent the same lujvo.
 * other may have unnecessary hyphens.
 *
 * @param corr A list of parts of the correct lujvo.
 * @param other A list of parts of a candidate to test.
 * @returns True if the lujvo are the same except for hyphens.
 */
function compareLujvoPieces(corr, other) {
    let i = 0;
    for (let j = 0; j < corr.length; j++) {
        const part = corr[j];
        if (part === other[i]) {
            i += 1;
            continue;
        }
        if (0 < i && i < other.length - 1
            && "rn".includes(other[i])
            && [Tarmi.CVV, Tarmi.CVhV].includes(rafsiTarmi(other[i - 1]))
            && (i > 1 || [Tarmi.CCVCV, Tarmi.CCVC, Tarmi.CCV].includes(rafsiTarmi(other[i + 1])))) {
            i += 1;
        }
        if (part === other[i])
            i += 1;
        else
            return false;
    }
    return i == other.length;
}
/**
 * Decompose lujvo to get a list of pieces (rafsi and hyphens). Raise
 * an error if the lujvo is not well-formed.
 *
 * @param lujvo A lujvo to decompose.
 * @param allowRNHyphens True if unnecessary r & n hyphens are allowed.
 * @param yHyphens Which y-hyphen rules to use.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns List of lujvo pieces (rafsi and hyphens).
 */
function jvokaha(lujvo, { yHyphens = YHyphenSetting.STANDARD, consonants = ConsonantSetting.CLUSTER, glides = false, allowMZ = false } = {}) {
    const arr = jvokaha2(lujvo, { yHyphens: yHyphens, allowMZ: allowMZ });
    const rafsiTanru = arr.filter(x => x.length > 2).map(x => `-${x}-`);
    if (rafsiTanru.length == 1) {
        throw new TypeError("not enough rafsi");
    }
    let correctLujvo;
    try {
        correctLujvo = getLujvoFromList(rafsiTanru, {
            generateCmevla: isConsonant(arr[arr.length - 1].slice(-1)),
            yHyphens: yHyphens,
            consonants: consonants,
            glides: glides,
            allowMZ: allowMZ
        })[0];
    }
    catch (e) {
        if (e instanceof NoLujvoFoundError)
            throw new DecompositionError(`no lujvo for ${rafsiTanru}`);
        else
            throw e;
    }
    let coolAndGood;
    if (yHyphens == YHyphenSetting.FORCE_Y)
        coolAndGood = correctLujvo === lujvo;
    else
        coolAndGood = compareLujvoPieces(jvokaha2(correctLujvo, { yHyphens: YHyphenSetting.STANDARD, allowMZ: allowMZ }), arr);
    if (coolAndGood)
        return arr;
    else
        throw new DecompositionError("malformed lujvo {" + lujvo +
            "}; it should be {" + correctLujvo + "}");
}
/**
 * Decompose lujvo to get a list of pieces (rafsi and hyphens).
 * Raises an error if the string is not decomposable, but not if it
 * is invalid for other reasons.
 *
 * @param lujvo A lujvo to decompose.
 * @param yHyphens Which y-hyphen rules to use.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns List of lujvo pieces (rafsi and hyphens).
 */
function jvokaha2(lujvo, { yHyphens = YHyphenSetting.STANDARD, allowMZ = false } = {}) {
    const original_lujvo = lujvo;
    const res = [];
    while (true) {
        if (lujvo === "")
            return res;
        // remove hyphen
        if (res.length > 0 && res[res.length - 1].length !== 1) { // hyphen cannot begin a word; nor can two hyphens
            if (lujvo[0] === "y") { // y-hyphen
                res.push(lujvo[0]);
                lujvo = lujvo.slice(1);
                continue;
            }
            else if (yHyphens !== YHyphenSetting.FORCE_Y
                && [Tarmi.CVV, Tarmi.CVhV].includes(rafsiTarmi(res[res.length - 1]))
                && (lujvo.slice(0, 2) === "nr" // n-hyphen is only allowed before r
                    || (lujvo[0] === "r" && isConsonant(lujvo[1]) && lujvo[1] !== "r")) // r followed by a consonant
            ) {
                res.push(lujvo[0]);
                lujvo = lujvo.slice(1);
                continue;
            }
            else if (yHyphens !== YHyphenSetting.STANDARD && lujvo.slice(0, 2) === "'y") {
                res.push(lujvo.slice(0, 2));
                lujvo = lujvo.slice(2);
                continue;
            }
        }
        // drop rafsi from front
        // CVV can always be dropped
        if (rafsiTarmi(lujvo.slice(0, 3)) === Tarmi.CVV
            && ["ai", "ei", "oi", "au"].includes(lujvo.slice(1, 3))) {
            res.push(lujvo.slice(0, 3));
            lujvo = lujvo.slice(3);
            continue;
        }
        // CVhV can always be dropped
        if (rafsiTarmi(lujvo.slice(0, 4)) === Tarmi.CVhV) {
            res.push(lujvo.slice(0, 4));
            lujvo = lujvo.slice(4);
            continue;
        }
        // CVCCY and CCVCY can always be dropped
        if ([Tarmi.CVCC, Tarmi.CCVC].includes(rafsiTarmi(lujvo.slice(0, 4)))) {
            if (isVowel(lujvo[1])) {
                if (!(allowMZ ? MZ_VALID : VALID).includes(lujvo.slice(2, 4)))
                    throw new InvalidClusterError(`Invalid cluster {${lujvo.slice(2, 4)}} in 
          {${original_lujvo}}`);
            }
            else {
                if (!INITIAL.includes(lujvo.slice(0, 2)))
                    throw new InvalidClusterError(`Invalid initial cluster {${lujvo.slice(0, 2)}} in 
          {${original_lujvo}}`);
            }
            if (lujvo.length === 4 || lujvo[4] === "y") {
                res.push(lujvo.slice(0, 4));
                if (lujvo[4] === "y")
                    res.push("y");
                lujvo = lujvo.slice(5);
                continue;
            }
        }
        // the final rafsi can be 5-letter
        if ([Tarmi.CVCCV, Tarmi.CCVCV].includes(rafsiTarmi(lujvo))) {
            res.push(lujvo);
            return res;
        }
        if (rafsiTarmi(lujvo.slice(0, 3)) === Tarmi.CVC) {
            if (BANNED_TRIPLES.includes(lujvo.slice(2, 5)))
                throw new InvalidClusterError(`Invalid triple {${lujvo.slice(2, 5)}} in {${original_lujvo}}`);
            res.push(lujvo.slice(0, 3));
            lujvo = lujvo.slice(3);
            continue;
        }
        if (rafsiTarmi(lujvo.slice(0, 3)) === Tarmi.CCV) {
            if (!INITIAL.includes(lujvo.slice(0, 2)))
                throw new InvalidClusterError(`Invalid initial cluster {${lujvo.slice(0, 2)}} in {${original_lujvo}}`);
            if (lujvo == original_lujvo && lujvo.slice(3, 5) == "'y")
                throw new NotBrivlaError(`{${original_lujvo}} starts with CCV'y, making it a slinku'i`);
            res.push(lujvo.slice(0, 3));
            lujvo = lujvo.slice(3);
            continue;
        }
        // if all fails...
        // console.log(res, lujvo)
        throw new DecompositionError("Failed to decompose {" + original_lujvo + "}");
    }
}
/**
 * Calculate the score for a lujvo
 *
 * @param lujvo the lujvo
 * @returns its score
 */
function scoreLujvo(lujvo, { generateCmevla = false, yHyphens = YHyphenSetting.STANDARD, consonants = ConsonantSetting.CLUSTER, expRafsiShapes = false, glides = false, allowMZ = false } = {}) {
    let settings = { generateCmevla, yHyphens, consonants, expRafsiShapes, glides, allowMZ };
    try {
        getVeljvo(lujvo, settings);
    }
    catch (e) {
        throw e;
    }
    let decomp;
    try {
        decomp = analyseBrivla(lujvo, settings)[1];
    }
    catch (e) {
        throw e;
    }
    return decomp.map(r => ["y", "n", "r", ""].includes(r) ? 1100 * r.length : score(r)).reduce((a, b) => a + b) - tiebreak(lujvo);
}
/**
 * Decompose a lujvo into a list of selrafsi and formatted rafsi.
 *
 * @param lujvo Lujvo to decompose.
 * @param yHyphens Which y-hyphen rules to use.
 * @param exp_rafsi_shapes True if experimental rafsi shapes are allowed.
 * @param consonants Which consonant rules to use.
 * @param glides True if glides count as consonants.
 * @param allowMZ True if mz is a valid consonant cluster.
 * @returns List of selrafsi and rafsi.
 */
function getVeljvo(lujvo, { yHyphens = YHyphenSetting.STANDARD, expRafsiShapes = false, consonants = ConsonantSetting.CLUSTER, glides = false, allowMZ = false } = {}) {
    const [bType, rafsiList] = analyseBrivla(lujvo, {
        yHyphens: yHyphens,
        expRafsiShapes: expRafsiShapes,
        consonants: consonants,
        glides: glides,
        allowMZ: allowMZ
    });
    if (![BrivlaType.LUJVO, BrivlaType.EXTENDED_LUJVO, BrivlaType.CMEVLA].includes(bType))
        throw new DecompositionError("Valsi is of type {" + bType + "}");
    return selrafsiListFromRafsiList(rafsiList, { yHyphens: yHyphens, allowMZ: allowMZ });
}

export {
  BrivlaType,
  normalise,
  analyseBrivla,
  searchSelrafsiFromRafsi,
  DecompositionError,
  InvalidClusterError,
  NotBrivlaError,
};
