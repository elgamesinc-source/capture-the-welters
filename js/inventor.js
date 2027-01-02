// The Welter inventor: a very small neural network that spells new names, one
// letter at a time, and the rest of a made-up Welter round each name. It learned
// from the names in zones.js (tools/build_inventor.py) and runs on the page:
// nothing is sent anywhere. No drawing here; js/invent.js does that.
import { BRAIN } from "./inventor-brain.js";
import { WORDS, SIZES, CLUES } from "./inventor-words.js";

const { back, letter, place, hidden, any } = BRAIN;
const open = ([big, text]) => { const raw = atob(text), a = new Float32Array(raw.length); for (let i = 0; i < a.length; i++) a[i] = ((raw.charCodeAt(i) << 24) >> 24) * big; return a; };
const W = Object.fromEntries(Object.entries(BRAIN.parts).map(([k, v]) => [k, open(v)]));

/** How likely each next letter is (0 ends the name), from the last letters and the zone. */
const wide = back * letter + place, seen = new Float32Array(wide), mid = new Float32Array(hidden);
export const guess = (last, zone) => {
  for (let i = 0; i < back; i++) seen.set(W.c.subarray(last[i] * letter, (last[i] + 1) * letter), i * letter);
  seen.set(W.z.subarray(zone * place, (zone + 1) * place), back * letter);
  mid.set(W.b);
  const { a, o } = W, out = Float32Array.from(W.p);
  for (let i = 0; i < wide; i++) { const v = seen[i], at = i * hidden; for (let j = 0; j < hidden; j++) mid[j] += v * a[at + j]; }
  for (let j = 0; j < hidden; j++) { const v = Math.tanh(mid[j]), at = j * 27; for (let k = 0; k < 27; k++) out[k] += v * o[at + k]; }
  return out;
};
export const odds = (out, heat = 1) => { const top = Math.max(...out), e = Array.from(out, (v) => Math.exp((v - top) / heat)), all = e.reduce((a, b) => a + b); return e.map((v) => v / all); };

// Names nobody should be shown, turned thirteen letters round: bits of bad words, and creatures that belong to other people.
const turn = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const BAD = new RegExp(turn("nyynu|nany|nahf|nefr|nffubyr|ovngpu|ovpu|ovgpu|oybjwbo|obyybpx|obare|obbo|pyvgbevf|pbpnv|pbpx|pbba|penc|phz|phag|qnza|qvpx|qvyqb|qeht|qhzonff|qlxr|rwnphyng|rerpgvba|snt|sngfb|spx|shp|shx|shd|tnl|tbqm|tbbx|unaqwbo|uragnv|urebva|uvgy|ubzb|uber|ubeal|uhzc|vqvbg|vfvf|wnpxnff|wnc|wrexbss|wrfhf|wrj|xvxr|xxx|xyna|yrfo|ylapu|znfgheong|zvys|zbyrfg|zbeba|zbgures|anmv|avt|baylsnaf|betnfz|cnxv|crqb|crr|cravf|cvff|cbb|cbea|chff|encr|encv|ergneq|fpebghz|frk|fung|fuvg|fyni|fyhg|fcrez|fcvp|fhvpvq|gneq|grfgvpyr|gvg|genaal|gheq|intv|jnax|jrgonpx|jube|mvyyn|nff$|^nff|ubr$|^ubr|qbat$|^zrgu|ahg$|ahgf$|onyyf$|^tbq|tbq$|^ub$|(^|[^f])uryy|^fgnyxre$|^fgernxre$|^fgevccre$|^penpxre$|^ubbxre$|^fhpxre$|^fgbare$"));
const TAKEN = turn("nobznfabj nofby nrtvfynfu nrebqnpgly ntteba nybzbzbyn nznhen nzcunebf nabevgu neobx neobyvin nepnavar nepunyhqba nepura neznyqb nhebehf ninyhtt ontba onarggr oneonenpyr oneobnpu onfgvbqba ongjvat ornegvp orrqevyy oryyvobyg oretzvgr orjrne ovanpyr ovfunec oynprcunyba oynfgbvfr obyqber obyghaq obarpynj obafyl obhssnynag objfre oenvkra oenzoyva oenivnel oerybbz oevbaar oebambe ohyonfnhe ohmmjbyr pnpghear pnylerk pncfnxvq pneovax pnexby pneenpbfgn pneinaun pnfpbba pnfgsbez pryrov pryrfgrryn pragvfxbepu prgvgna punepnqrg punevmneq puneznaqre pungbg pureevz puvzpune puvzrpub puvapubh puvatyvat pubzcre pvaqrenpr pynzcrey pynhapure pynlqby pyrsnoyr pyrssn pybhqwhzcre pbnybffny pbzorr pbecuvfu pbefbyn pbeivxavtug penqvyl penzbenag penavqbf pebnthax pebong pebpnybe pebpbanj pehfgyr phopubb phobar plpyvmne plaqndhvy qnexenv qnexjvat qnegevk qrngupynj qrngujvat qrpvqhrlr qrvab qvggb qbyyvi qbaxrlxbat qentnchyg qentbavgr qenzcn qencvba qernqanj qernqjvat qerqanj qerrcl qevsybba qevyohe qevmmvyr qehqqvtba qhpxyrgg qhenag qhfxhyy qhfgbk ryrpgevxr ryrxvq rytlrz rzobne rzbytn ranzbehf rgreanghf snyvaxf srnebj sreebfrrq sreebgubea svaarba synzvtb synccyr synerba syrgpuvaqre syvggyr sybrggr sybentngb sybetrf syhggreznar syltba sbznagvf sbbathf sevyyvfu sebtnqvre sebfynff sebfzbgu tnovgr tnyynqr tnyinaghyn tnzren tnepubzc tnetnanpy tratne trbqhqr tvoyr tvtnyvgu tvtna tvengvan tynprba tynyvr tynzrbj tynfgevre tyvfpbe tybbz tbtbng tbyong tbyqrra tbyqhpx tbyrz tbyrgg tbbqen tbbzl tberolff tbgubevgn tbhetrvfg tenaohyy tenccybpg teniryre terngghfx ternineq terrqrag tevzre tevzybpx tevzzfaney tebgyr tebjyvgur thycva thzfubbf thmmybeq tlnenqbf unggrerar unggerz unhagre unjyhpun unkbehf urngzbe urngena uryvbyvfx urenpebff ubarqtr ubbxsnat ubbcn ubbgubbg ubefrn ubhaqbbz ubhaqbhe ubhaqfgbar uhagnvy ulqenccyr ulqervtba vaqrrqrr vasreancr vaxnl vebaobhyqre vebapebja vebaunaqf vebauvqr vebazbgu vebagubeaf vebagernqf vilfnhe wnatzbb wryyvprag wbygrba xnohgbcf xrpyrba xryqrb xvatqen xvatyre xyvax xbssvat xbznyn xbzzbb xbat xbbcn xbenvqba xenool xevpxrgbg xevpxrghar xebbxbqvyr xlherz ynveba ynzcrag ynaqbehf ynaghea yncenf yneirfgn yneivgne yrpubax yvpxvghat yvrcneq yvyrrc yvyyvchc yvabbar yvggra ybzoer ybgnq ybhqerq yhpnevb yhqvpbyb yhzvarba yhanyn yhangbar yhenagvf yhkvb yhkenl znpunzc znpubxr znpubc zntol zntpnetb zntrnean zntzne zntzbegne zntarzvgr zntargba znynzne znzbfjvar znaqvohmm znarpgevp znaxrl znagvar znenpghf znerrc znevyy znebjnx znefunqbj znefugbzc znfdhrenva znjvyr zrtngeba zryzrgny zrygna zrgntebff zrgnat zvenvqba zbygerf zbasreab zberyhyy zbeterz zbguvz zbguzna zbguen zhqoenl zhqxvc zhqfqnyr zhfunean anpyv avpxvg avqbxvat avqbevan avqbevab avtugjvat avargnyrf abpgbjy abvong abvirea ahzry bofgntbba bvaxbybtar bznfgne bavk beorrgyr bevpbevb cnynsva cnybffnaq cnycvgbnq cnapunz cnatbeb cnacbhe cnafrne cnenf cngeng cnjzbg crpunehag cryvccre creefrexre cunaghzc cuvbar cvqtrbg cvarpb cyhfyr cbyvgbrq cbyvjengu cevznevan cevzrncr chzcxnobb chzcxvat chcvgne clebne dhvynin dhvyynqva enobbg enzcneqbf engvpngr enirapynj erqjvat ertvebpx ertvfgrry eryvpnagu eryybe erzbenvq erfuvenz eulqba eulubea eulcrevbe ebnevatzbba ebpxehss ebqna ebttraebyn ebylpbyl ebfrenqr ebgbz ebjyrg ehssyrg fnynzrapr fnaqvyr fnaqfuerj fnaqfynfu fnjfohpx fpbyvcrqr fpbeohaal fpenttl fplgure frnqen frnxvat frvfzvgbnq fragerg frecrevbe freivar frivcre frjnqqyr funqbjsnat funecrqb funlzva furyyqre furyybf furyzrg fuvryqba fuvak fuebbqyr fuhpxyr fvypbba fvyinyyl fvmmyvcrqr fxnezbel fxvggl fxeryc fxhyypehfure fxhagnax fynxvat fynxbgu fyvttbb fyvgurejvat fybjxvat fyhtzn fabz fabire fahoohyy fbybfvf fbyebpx fcrnebj fcurny fcvanenx fcvaqn fcvevgbzo fcbvax fgnagyre fgnencgbe fgnenivn fgneyl fgnefpernz fgrryvk fgvatre fgbezoernxre fgbezphggre fgbhgynaq fghasvfx fghaxl fhasyben fhaxrea fjnybg fjnzcreg fjnaan fjryybj gnvyybj gnybasynzr gnaqrznhf gnatryn gnebhaghyn gnhebf gragnpbby grcvt greebepynj guhaqrepenpxre guhaqhehf gvatyh gvaxngba gbepuvp gbexbny gbeanqhf gbhpnaaba gbkvpebnx gbkgevpvgl genadhvyy gencvapu geriranag gehzornx gfnerran ghegbangbe glcuybfvba glenavgne glenagehz glehag habja hefnevat inavyyvfu inebbz iravcrqr irabzbgu irabang irahfnhe ivtbebgu ibyorng ibypnavba ibypneban ibygbeo ihyynol jnvybeq jnegbegyr jngpubt jnggery jrnivyr jrrqyr juveyvcrqr juvfpnfu juvfzhe jvathyy jbbong jbbybb jbbcre lnzcre mnatbbfr mrxebz mrenben mbebnex mhong").split(" ");

const bits = (name, k) => { const s = `^${name}$`; return Array.from({ length: Math.max(0, s.length - k + 1) }, (_, i) => s.slice(i, i + k)); };
const oneOff = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0;
  while (i < a.length && a[i] === b[i]) i++;
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
};
const same = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
const an = (words) => (/^[aeiou]/.test(words) && !/^(uni|use)/.test(words) ? "an " : "a ") + words;

export const inventor = (zones, random = Math.random) => {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const mine = zones.map((z) => z.list.map((w) => w[0].toLowerCase())), real = mine.flat();
  const threes = new Set(real.flatMap((n) => bits(n, 3))), fours = new Set(real.flatMap((n) => bits(n, 4))), shown = new Set(), known = new Map();

  /** Can it be said, is it clean, and is it really new? */
  const good = (n) => {
    if (n.length < 6 || n.length > 12 || shown.has(n) || BAD.test(n)) return false;
    if (!bits(n, 3).every((b) => threes.has(b)) || !fours.has(`${n}$`.slice(-4)) || !fours.has(`${n}$`.slice(-5, -1))) return false;
    const four = bits(n, 4);
    if (four.filter((b) => fours.has(b)).length < four.length * 0.7) return false;
    return !TAKEN.some((t) => oneOff(n, t)) && !real.some((r) => same(n, r) >= n.length - 1 || oneOff(n, r) || (r.length > 5 && n.includes(r)));
  };
  /** The first letters of a real Welter from the zone; the network does the rest. */
  const spell = (zone) => {
    const from = pick(mine[zone]);
    let name = from.slice(0, Math.min(from.length - 3, 3 + Math.floor(random() * 3))), sure = 0, n = 0;
    while (name.length <= 12) {
      const key = zone + name.slice(-back);
      let p = known.get(key);
      if (!p) {
        const last = Array.from({ length: back }, (_, i) => { const c = name.charCodeAt(name.length - back + i); return c ? c - 96 : 0; });
        known.set(key, p = odds(guess(last, zone), 0.75));
      }
      let at = random(), c = 0;
      while (c < 26 && (at -= p[c]) > 0) c++;
      sure += Math.log(p[c]); n++;
      if (!c) return { name, sure: sure / n };
      name += String.fromCharCode(96 + c);
      if (!threes.has(name.slice(-3))) return null;   // no name of ours has these three letters in a row
    }
    return null;
  };
  const nameFor = (zone) => {
    const got = [];
    for (let t = 0; t < 900 && got.length < 4; t++) { const one = spell(zone); if (one && good(one.name) && !got.some((g) => g.name === one.name)) got.push(one); }
    if (!got.length) return null;
    const { name } = pick(got.sort((a, b) => b.sure - a.sure).slice(0, 2));
    shown.add(name);
    return name;
  };
  const line = (name, zone, rarity) => {
    const w = WORDS[zone], clue = (CLUES.find(([end]) => end.test(name)) || [])[1] || {}, part = pick(w.parts);
    const animal = clue.animal ? (w.animals.find((a) => a.endsWith(clue.animal)) || (zones[zone].name === "ROBOT CITY" ? "robot " : "") + clue.animal) : pick(w.animals);
    const look = clue.many ? `with ${part} ${clue.many}` : clue.one ? `with ${an(`${part} ${clue.one}`)}` : pick(w.looks);
    const size = pick(SIZES[rarity].filter((s) => !look.includes(s)));
    return `${an(`${size} ${animal}`)} ${look}. ${clue.does || pick(w.habits)}`.replace(/^a/, "A");
  };
  /** A made-up Welter for a zone, or for any. Its rarity is as common as it is among that zone's own. */
  const invent = (zone = null) => {
    for (;;) {
      const z = zone ?? Math.floor(random() * zones.length), name = nameFor(z), rarity = pick(zones[z].list)[1];
      if (!name) { shown.clear(); continue; }
      return { name: name[0].toUpperCase() + name.slice(1), zone: z, rarity, text: line(name, z, rarity) };
    }
  };
  return { invent, good, line, real };
};
