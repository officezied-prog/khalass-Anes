"""Khalass font library builder.

Usage:  python -I fontbuild.py <tee-studio dir> <download dir> <report.json>

Downloads open-licence fonts from the Google Fonts repository (github.com/google/fonts),
keeps one or two weights per family, cuts each font down to the characters people use
(common Chinese / Japanese / Korean characters, all of Latin, Arabic, Persian and Devanagari),
and writes them as small script files the app can load anywhere (claude.ai, a web host,
or a double-clicked file with no internet):

  fonts/f/<face>.js    KFONT("<face>","<base64 woff2>");
  fonts/previews.js    KFPREV({"<id>":"<base64 woff2 of the sample text>",...});
  fonts/catalog.js     window.KF_CATALOG={v:1,sets:{...},fonts:[...]};
  fonts/LICENSES.txt   who made each font and the licence texts
"""
import sys, os, re, json, base64, io, time, urllib.request, urllib.parse, traceback
import concurrent.futures as cf
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer

# (family, faces, lang, style tags, short description, priority 1..3)
C = [
 # ---------------- Latin: clean & app fonts
 ('Inter','400,600,800','latin','clean','Clean sans',1),
 ('Montserrat','800','latin','clean bold','Geometric bold',1),
 ('Poppins','800','latin','clean','Round geometric',1),
 ('Rubik','800','latin','clean round','Soft sans',2),
 ('Nunito','900','latin','clean round','Rounded',2),
 ('Roboto','900','latin','clean','Roboto black',3),
 ('Space Grotesk','700','latin','clean tech','Space grotesk',3),
 ('Outfit','800','latin','clean','Outfit',3),
 ('Lexend','800','latin','clean','Lexend',3),
 ('Sora','800','latin','clean','Sora',3),
 # bold display & sport
 ('Anton','400','latin','bold','Bold tall',1),
 ('Bebas Neue','400','latin','bold sport','Tall capitals',1),
 ('Oswald','700','latin','bold','Condensed',1),
 ('Teko','700','latin','sport bold','Sport condensed',1),
 ('Archivo Black','400','latin','bold','Black sans',2),
 ('Staatliches','400','latin','bold sport','Poster capitals',2),
 ('League Gothic','400','latin','bold','League gothic',2),
 ('Big Shoulders Display','900','latin','sport bold','Chicago',2),
 ('Passion One','700','latin','bold','Passion',3),
 ('Paytone One','400','latin','bold','Paytone',3),
 ('Six Caps','400','latin','bold','Ultra tall',3),
 ('Fjalla One','400','latin','bold','Fjalla',3),
 ('Alumni Sans Collegiate One','400','latin','sport','Varsity',1),
 ('Graduate','400','latin','sport retro','College',1),
 ('Racing Sans One','400','latin','sport','Racing',2),
 ('Russo One','400','latin','sport tech','Russo',2),
 ('Squada One','400','latin','sport','Squad',3),
 ('Jersey 10','400','latin','sport pixel','Pixel jersey',2),
 # street & graffiti
 ('Bungee','400','latin','street sport','Street block',1),
 ('Bungee Shade','400','latin','street retro','3D shade',1),
 ('Bungee Inline','400','latin','street','Inline block',2),
 ('Permanent Marker','400','latin','street hand','Marker pen',1),
 ('Sedgwick Ave Display','400','latin','street','Graffiti tag',1),
 ('Bangers','400','latin','street cute','Comic book',1),
 ('Knewave','400','latin','street brush','Brush street',1),
 ('Rock Salt','400','latin','street hand','Rough marker',2),
 ('Rubik Spray Paint','400','latin','street','Spray paint',1),
 ('Rubik Wet Paint','400','latin','street horror','Dripping paint',1),
 ('Rubik Glitch','400','latin','street tech','Glitch',1),
 ('Rubik Mono One','400','latin','bold street','Heavy round',2),
 ('Rubik Dirt','400','latin','street','Worn print',2),
 ('Rubik Burned','400','latin','street','Burned',2),
 ('Rubik Distressed','400','latin','street','Distressed',2),
 ('Rubik Moonrocks','400','latin','street cute','Moon rocks',2),
 ('Rubik Puddles','400','latin','cute','Puddles',2),
 ('Rubik Beastly','400','latin','horror','Beastly',2),
 ('Rubik Vinyl','400','latin','retro','Vinyl outline',2),
 ('Rubik Bubbles','400','latin','cute','Bubbles',2),
 ('Rubik 80s Fade','400','latin','retro','80s fade',2),
 ('Rubik Doodle Shadow','400','latin','cute','Doodle shadow',2),
 ('Rubik Maze','400','latin','street','Maze',3),
 ('Rubik Iso','400','latin','street','Isometric',3),
 ('Rubik Marker Hatch','400','latin','street','Marker hatch',3),
 ('Rubik Storm','400','latin','street','Storm',3),
 ('Rubik Gemstones','400','latin','cute','Gemstones',3),
 ('Frijole','400','latin','horror street','Rough western',2),
 ('Lacquer','400','latin','street brush','Painted',2),
 # brush, hand & script
 ('Kaushan Script','400','latin','brush script','Brush script',1),
 ('Caveat Brush','400','latin','brush hand','Brush hand',2),
 ('Mr Dafoe','400','latin','script brush','Signature brush',2),
 ('Caveat','700','latin','hand','Notebook hand',1),
 ('Shadows Into Light','400','latin','hand','Light hand',2),
 ('Gloria Hallelujah','400','latin','hand cute','Comic hand',2),
 ('Indie Flower','400','latin','hand','Indie hand',2),
 ('Patrick Hand','400','latin','hand','Neat hand',3),
 ('Architects Daughter','400','latin','hand','Architect hand',3),
 ('Reenie Beanie','400','latin','hand','Scribble',3),
 ('Covered By Your Grace','400','latin','hand','Felt pen',3),
 ('Gochi Hand','400','latin','hand cute','Kid hand',3),
 ('Finger Paint','400','latin','cute hand','Finger paint',3),
 ('Comic Neue','700','latin','cute hand','Comic',3),
 ('Pacifico','400','latin','script retro','Surf script',1),
 ('Lobster','400','latin','script retro','Lobster',1),
 ('Dancing Script','700','latin','script','Dancing script',1),
 ('Great Vibes','400','latin','script','Wedding script',2),
 ('Sacramento','400','latin','script','Thin signature',2),
 ('Yellowtail','400','latin','script retro','Retro script',2),
 ('Satisfy','400','latin','script','Satisfy',3),
 ('Allura','400','latin','script','Elegant script',3),
 ('Alex Brush','400','latin','script','Alex brush',3),
 ('Cookie','400','latin','script retro','Diner script',3),
 ('Leckerli One','400','latin','script cute','Fat script',3),
 # retro & vintage
 ('Righteous','400','latin','retro','Retro round',1),
 ('Monoton','400','latin','retro','Neon lines',1),
 ('Shrikhand','400','latin','retro bold','Fat italic',1),
 ('Rye','400','latin','retro','Western',1),
 ('Special Elite','400','latin','retro','Typewriter',2),
 ('Abril Fatface','400','latin','serif retro','Fat serif',2),
 ('Bowlby One SC','400','latin','bold sport','Wide heavy',2),
 ('Faster One','400','latin','retro sport','Speed lines',2),
 ('Lilita One','400','latin','bold cute','Friendly bold',2),
 ('Titan One','400','latin','cute bold','Bubble bold',2),
 ('Alfa Slab One','400','latin','bold retro','Slab',2),
 ('Ultra','400','latin','bold retro','Ultra slab',3),
 ('Fascinate Inline','400','latin','retro','Art deco inline',3),
 ('Sancreek','400','latin','retro','Wild west',3),
 ('Ewert','400','latin','retro','Western shade',3),
 ('Limelight','400','latin','retro serif','Art deco',3),
 ('Poiret One','400','latin','retro serif','Deco thin',3),
 ('Holtwood One SC','400','latin','retro sport','Wood type',3),
 # pixel & game
 ('Press Start 2P','400','latin','pixel','Arcade',1),
 ('Silkscreen','400','latin','pixel','Pixel',1),
 ('VT323','400','latin','pixel','Terminal',2),
 ('Pixelify Sans','700','latin','pixel','Pixel bold',2),
 ('Doto','900','latin','pixel tech','Dot matrix',2),
 ('Tiny5','400','latin','pixel','Tiny pixel',3),
 # gothic & metal
 ('UnifrakturMaguntia','400','latin','gothic','Blackletter',1),
 ('Pirata One','400','latin','gothic','Pirate gothic',1),
 ('Grenze Gotisch','800','latin','gothic','Modern gothic',1),
 ('Metal Mania','400','latin','gothic horror','Metal band',1),
 ('UnifrakturCook','700','latin','gothic','Heavy blackletter',2),
 ('New Rocker','400','latin','gothic','Rock',2),
 ('Jacquard 24','400','latin','gothic pixel','Pixel gothic',2),
 ('Fruktur','400','latin','gothic','Fraktur',3),
 ('Germania One','400','latin','gothic','Germania',3),
 # horror
 ('Creepster','400','latin','horror','Creepy',1),
 ('Nosifer','400','latin','horror','Blood drip',1),
 ('Butcherman','400','latin','horror','Butcher',2),
 ('Eater','400','latin','horror','Eaten',2),
 ('Jolly Lodger','400','latin','horror cute','Spooky',3),
 ('Griffy','400','latin','horror cute','Witchy',3),
 # cute & bubble
 ('Fredoka','700','latin','cute round','Soft round',1),
 ('Luckiest Guy','400','latin','cute bold','Cartoon',1),
 ('Chewy','400','latin','cute','Chewy',2),
 ('Bubblegum Sans','400','latin','cute','Bubblegum',2),
 ('Sour Gummy','800','latin','cute','Gummy',2),
 ('Sniglet','800','latin','cute round','Sniglet',3),
 ('Coiny','400','latin','cute round','Coin',3),
 ('Grandstander','900','latin','cute','Playful',3),
 # stencil & army
 ('Black Ops One','400','latin','stencil','Army stencil',1),
 ('Stardos Stencil','700','latin','stencil','Old stencil',2),
 ('Saira Stencil One','400','latin','stencil tech','Tech stencil',2),
 ('Allerta Stencil','400','latin','stencil','Clean stencil',3),
 ('Wallpoet','400','latin','stencil tech','Wall stencil',3),
 # elegant & fashion
 ('Playfair Display','700,700i','latin','serif','Fashion serif',1),
 ('Cinzel','700','latin','serif','Roman capitals',1),
 ('Bodoni Moda','800','latin','serif','Bodoni',2),
 ('DM Serif Display','400','latin','serif','Display serif',2),
 ('Cinzel Decorative','700','latin','serif','Decorative capitals',2),
 ('Prata','400','latin','serif','Prata',3),
 ('Yeseva One','400','latin','serif','Yeseva',3),
 ('Italiana','400','latin','serif','Italiana',3),
 ('Cormorant Garamond','700','latin','serif','Garamond',3),
 # tech & future
 ('Orbitron','900','latin','tech','Sci-fi',1),
 ('Audiowide','400','latin','tech retro','Audiowide',1),
 ('Michroma','400','latin','tech','Wide tech',2),
 ('Zen Dots','400','latin','tech','Zen dots',2),
 ('Tektur','800','latin','tech','Tektur',2),
 ('Major Mono Display','400','latin','tech','Mono display',3),
 ('Exo 2','800','latin','tech','Exo',3),
 ('Oxanium','800','latin','tech','Oxanium',3),
 ('Chakra Petch','700','latin','tech','Chakra',3),
 ('Share Tech Mono','400','latin','tech','Tech mono',3),
 # ---------------- Arabic
 ('Cairo','400,900','arabic','clean','Modern Arabic',1),
 ('Amiri','400,700','arabic','serif calli','Classic naskh',1),
 ('Reem Kufi','400,700','arabic','calli','Kufi',1),
 ('Lalezar','400','persian','bold','Bold display',1),
 ('Tajawal','800','arabic','clean','Tajawal',1),
 ('El Messiri','700','arabic','serif','Messiri',1),
 ('Changa','800','arabic','bold tech','Changa',1),
 ('Lemonada','700','arabic','cute round','Lemonada',1),
 ('Marhey','700','arabic','cute hand','Marhey',1),
 ('Rakkas','400','arabic','bold retro','Rakkas',1),
 ('Aref Ruqaa','700','arabic','calli','Ruqaa',1),
 ('Blaka','400','arabic','gothic','Arabic gothic',1),
 ('Handjet','700','arabic','pixel','Arabic pixel',1),
 ('Almarai','800','arabic','clean','Almarai',2),
 ('Katibeh','400','arabic','retro','Katibeh',2),
 ('Mirza','700','arabic','serif','Mirza',2),
 ('Blaka Hollow','400','arabic','gothic','Hollow gothic',2),
 ('Noto Kufi Arabic','900','arabic','calli bold','Heavy kufi',2),
 ('Noto Naskh Arabic','700','arabic','serif','Naskh',2),
 ('Markazi Text','700','arabic','serif','Markazi',2),
 ('Baloo Bhaijaan 2','800','arabic','cute round','Baloo Arabic',2),
 ('Readex Pro','700','arabic','clean tech','Readex',2),
 ('Kufam','800','arabic','calli bold','Kufam',2),
 ('Qahiri','400','arabic','calli','Qahiri kufi',2),
 ('Badeen Display','400','arabic','bold','Badeen',2),
 ('Harmattan','700','arabic','clean','Harmattan',3),
 ('Alkalami','400','arabic','calli','Alkalami',3),
 ('Zain','800','arabic','clean','Zain',3),
 ('Playpen Sans Arabic','700','arabic','hand cute','Playpen',3),
 ('Ruwudu','700','arabic','calli','Ruwudu',3),
 ('Lateef','700','arabic','serif','Lateef',3),
 ('Scheherazade New','700','arabic','serif','Scheherazade',3),
 ('IBM Plex Sans Arabic','700','arabic','clean','Plex Arabic',3),
 ('Mada','900','arabic','clean','Mada',3),
 # ---------------- Persian
 ('Vazirmatn','400,900','persian','clean','Persian sans',1),
 ('Jomhuria','400','persian','bold','Jomhuria',1),
 ('Noto Nastaliq Urdu','700','persian','calli','Nastaliq',1),
 ('Gulzar','400','persian','calli','Nastaliq display',1),
 ('Estedad','800','persian','clean bold','Estedad',2),
 ('Kalameh','800','persian','clean','Kalameh',2),
 # ---------------- Hindi (Devanagari)
 ('Noto Sans Devanagari','400,900','hi','clean','Hindi sans',1),
 ('Hind','700','hi','clean','Hind',1),
 ('Rozha One','400','hi','serif bold','Rozha',1),
 ('Yatra One','400','hi','calli bold','Yatra',1),
 ('Kalam','700','hi','hand','Kalam hand',1),
 ('Rajdhani','700','hi','tech','Rajdhani',1),
 ('Baloo 2','800','hi','cute round','Baloo',1),
 ('Modak','400','hi','cute bold','Bubble',1),
 ('Jaini','400','hi','gothic','Hindi gothic',1),
 ('Mukta','800','hi','clean','Mukta',2),
 ('Khand','700','hi','sport bold','Khand',2),
 ('Amita','700','hi','calli script','Amita',2),
 ('Eczar','800','hi','serif','Eczar',2),
 ('Sarpanch','900','hi','tech bold','Sarpanch',2),
 ('Kumar One','400','hi','bold retro','Kumar',2),
 ('Tiro Devanagari Hindi','400','hi','serif','Tiro',3),
 ('Dekko','400','hi','hand','Dekko',3),
 ('Biryani','900','hi','bold','Biryani',3),
 ('Palanquin Dark','700','hi','bold','Palanquin',3),
 ('Laila','700','hi','serif','Laila',3),
 ('Arya','700','hi','serif','Arya',3),
 ('Gotu','400','hi','clean','Gotu',3),
 ('Halant','700','hi','serif','Halant',3),
 # ---------------- Chinese (simplified)
 ('Noto Sans SC','400,900','zh','clean','Chinese sans',1),
 ('ZCOOL KuaiLe','400','zh','cute','Happy',1),
 ('ZCOOL QingKe HuangYou','400','zh','bold retro','Display',1),
 ('Ma Shan Zheng','400','zh','brush calli','Brush calligraphy',1),
 ('Zhi Mang Xing','400','zh','brush calli','Running brush',1),
 ('Liu Jian Mao Cao','400','zh','brush calli','Grass script',2),
 ('Long Cang','400','zh','hand','Handwriting',2),
 ('ZCOOL XiaoWei','400','zh','serif','Elegant',2),
 ('Noto Serif SC','900','zh','serif','Chinese serif',2),
 # Chinese (traditional)
 ('Noto Sans TC','700','zht','clean','Traditional sans',2),
 ('LXGW WenKai TC','400','zht','hand','WenKai',2),
 # ---------------- Japanese
 ('Noto Sans JP','400,900','ja','clean','Japanese gothic',1),
 ('Dela Gothic One','400','ja','bold','Extra bold',1),
 ('Yuji Syuku','400','ja','calli brush','Brush',1),
 ('Reggae One','400','ja','street','Reggae',1),
 ('RocknRoll One','400','ja','street round','Rock and roll',1),
 ('DotGothic16','400','ja','pixel','Pixel',1),
 ('Potta One','400','ja','brush cute','Fat brush',1),
 ('Hachi Maru Pop','400','ja','cute','Cute pop',1),
 ('Mochiy Pop One','400','ja','cute bold','Pop',1),
 ('Rampart One','400','ja','retro street','3D block',2),
 ('Yusei Magic','400','ja','hand cute','Magic marker',2),
 ('Zen Maru Gothic','700','ja','round clean','Rounded',2),
 ('Train One','400','ja','retro','Train',2),
 ('Yomogi','400','ja','hand','Handwriting',2),
 ('Shippori Mincho','800','ja','serif','Mincho',2),
 ('M PLUS Rounded 1c','800','ja','round','M+ rounded',2),
 ('Darumadrop One','400','ja','cute','Daruma',2),
 ('Stick','400','ja','street','Stick',3),
 ('Kaisei Decol','700','ja','serif','Decol',3),
 ('Zen Kurenaido','400','ja','brush hand','Kurenaido',3),
 ('Klee One','600','ja','hand','Klee',3),
 ('New Tegomin','400','ja','serif retro','Tegomin',3),
 ('Yuji Boku','400','ja','calli','Boku brush',3),
 ('Zen Antique','400','ja','serif retro','Antique',3),
 ('Kiwi Maru','500','ja','round cute','Kiwi',3),
 # ---------------- Korean
 ('Noto Sans KR','400,900','ko','clean','Korean sans',1),
 ('Black Han Sans','400','ko','bold sport','Black Han',1),
 ('Do Hyeon','400','ko','bold','Do Hyeon',1),
 ('Jua','400','ko','cute round','Jua',1),
 ('Nanum Pen Script','400','ko','hand','Pen script',1),
 ('Nanum Brush Script','400','ko','brush','Brush',1),
 ('Bagel Fat One','400','ko','cute bold','Bagel',1),
 ('Gasoek One','400','ko','bold','Gasoek',1),
 ('Gamja Flower','400','ko','hand cute','Gamja',2),
 ('Nanum Myeongjo','800','ko','serif','Myeongjo',2),
 ('Gugi','400','ko','retro','Gugi',2),
 ('Yeon Sung','400','ko','retro','Yeon Sung',2),
 ('Dokdo','400','ko','hand brush','Dokdo',2),
 ('East Sea Dokdo','400','ko','brush','East Sea',2),
 ('Gaegu','700','ko','hand cute','Gaegu',2),
 ('Song Myung','400','ko','serif calli','Song Myung',2),
 ('Kirang Haerang','400','ko','hand street','Kirang',2),
 ('Dongle','700','ko','round cute','Dongle',2),
 ('Sunflower','700','ko','clean','Sunflower',3),
 ('Hi Melody','400','ko','hand','Hi Melody',3),
 ('Poor Story','400','ko','cute','Poor Story',3),
 ('Stylish','400','ko','serif','Stylish',3),
 ('Cute Font','400','ko','cute','Cute',3),
 ('Single Day','400','ko','cute hand','Single Day',3),
 ('Black And White Picture','400','ko','retro','Old movie',3),
 ('Gowun Dodum','400','ko','clean','Gowun',3),
 ('Orbit','400','ko','tech','Orbit',3),
 ('Moirai One','400','ko','retro','Moirai',3),
]
CJK = {'zh', 'zht', 'ja', 'ko'}
MAXPRIO = {'zh': 2, 'zht': 2, 'ja': 2, 'ko': 2}
# woff2 bytes allowed per CJK language (lowest priority / biggest dropped first)
BUDGET = {'zh': 11.5e6, 'zht': 3.5e6, 'ja': 12e6, 'ko': 8e6}
SAMPLE = {'latin': 'Street Style', 'arabic': 'خلاص', 'persian': 'زندگی', 'hi': 'आज़ादी',
          'zh': '自由梦想', 'zht': '自由夢想', 'ja': '東京ナイト', 'ko': '서울 스타일'}

def dbcs(enc, rows, cols, stop=None):
    out = []
    for hi in rows:
        for lo in cols:
            if stop and (hi, lo) > stop:
                return out
            try:
                ch = bytes([hi, lo]).decode(enc)
                if len(ch) == 1 and ord(ch) > 0x2E7F:
                    out.append(ch)
            except Exception:
                pass
    return out

SETS = {
    'zh': dbcs('gb2312', range(0xB0, 0xD8), range(0xA1, 0xFF)),                       # GB2312 level 1 (3755)
    'zht': dbcs('big5', range(0xA4, 0xC7), list(range(0x40, 0x7F)) + list(range(0xA1, 0xFF)), (0xC6, 0x7E)),  # Big5 common (5401)
    'ja': dbcs('euc_jp', range(0xB0, 0xD0), range(0xA1, 0xFF)),                       # JIS level 1 kanji (2965)
    'ko': dbcs('euc_kr', range(0xB0, 0xC9), range(0xA1, 0xFF)),                       # KS X 1001 hangul (2350)
}
def R(*pairs):
    s = set()
    for a, b in pairs:
        s.update(range(a, b + 1))
    return s
LATIN = R((0x20, 0x7E), (0xA0, 0x24F), (0x2B0, 0x36F), (0x370, 0x3FF), (0x400, 0x52F), (0x1E00, 0x1EFF),
          (0x2000, 0x206F), (0x20A0, 0x20C0), (0x2100, 0x215F), (0x2190, 0x21FF), (0x2212, 0x2212), (0x2460, 0x24FF),
          (0x2500, 0x25FF), (0x2600, 0x27BF), (0xFB00, 0xFB06), (0xFFFD, 0xFFFD))
ARAB = R((0x600, 0x6FF), (0x750, 0x77F), (0x8A0, 0x8FF), (0xFB50, 0xFDFF), (0xFE70, 0xFEFF), (0x200C, 0x200F))
DEVA = R((0x900, 0x97F), (0xA8E0, 0xA8FF), (0x1CD0, 0x1CFF), (0x200C, 0x200D), (0x25CC, 0x25CC))
HEBR = R((0x590, 0x5FF), (0xFB1D, 0xFB4F))
BASIC = R((0x20, 0x7E), (0xA0, 0xFF), (0x2000, 0x206F), (0x20A0, 0x20C0), (0x2190, 0x21FF), (0x25A0, 0x25FF), (0x2600, 0x26FF))
CJKC = R((0x3000, 0x303F), (0xFF00, 0xFFEF))
KANA = R((0x3040, 0x30FF), (0x31F0, 0x31FF))
JAMO = R((0x3131, 0x318E))
def wanted(lang):
    if lang == 'ja':
        return BASIC | CJKC | KANA | {ord(c) for c in dbcs('euc_jp', range(0xA1, 0xA9), range(0xA1, 0xFF))} | {ord(c) for c in SETS['ja']}
    if lang in ('zh', 'zht'):
        return BASIC | CJKC | {ord(c) for c in SETS[lang]}
    if lang == 'ko':
        return BASIC | CJKC | JAMO | {ord(c) for c in SETS['ko']}
    return LATIN | ARAB | DEVA | HEBR

UA = {'User-Agent': 'font-library-build/1.0'}
RAW = 'https://raw.githubusercontent.com/google/fonts/main/'
def get(url, path=None, tries=4):
    for t in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                data = r.read()
            if path:
                with open(path, 'wb') as f:
                    f.write(data)
            return data
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            time.sleep(2 + t * 3)
        except Exception:
            time.sleep(2 + t * 3)
    return None

def fid(family):
    return re.sub(r'[^a-z0-9]', '', family.lower())

def parse_meta(txt):
    fonts = []
    for blk in re.findall(r'\nfonts\s*\{(.*?)\n\}', '\n' + txt, re.S):
        g = lambda k: (re.search(k + r':\s*"([^"]*)"', blk) or [None, None])[1]
        w = re.search(r'weight:\s*(\d+)', blk)
        fonts.append({'style': g('style') or 'normal', 'weight': int(w.group(1)) if w else 400,
                      'file': g('filename'), 'copyright': g('copyright') or ''})
    axes = {}
    for tag, lo, hi in re.findall(r'axes\s*\{\s*tag:\s*"(\w+)"\s*min_value:\s*([\d.\-]+)\s*max_value:\s*([\d.\-]+)', txt):
        axes[tag] = (float(lo), float(hi))
    name = (re.search(r'^name:\s*"([^"]+)"', txt, re.M) or [None, None])[1]
    return {'name': name, 'fonts': [f for f in fonts if f['file']], 'axes': axes}

def resolve(family, dl):
    d = fid(family)
    for lic in ('ofl', 'apache', 'ufl'):
        cache = os.path.join(dl, f'{lic}__{d}__METADATA.pb')
        if os.path.exists(cache):
            txt = open(cache, encoding='utf-8').read()
        else:
            data = get(f'{RAW}{lic}/{d}/METADATA.pb')
            if data is None:
                continue
            txt = data.decode('utf-8', 'replace')
            open(cache, 'w', encoding='utf-8').write(txt)
        meta = parse_meta(txt)
        meta['lic'], meta['dir'] = lic, d
        lf = 'OFL.txt' if lic == 'ofl' else ('LICENSE.txt' if lic == 'apache' else 'UFL.txt')
        lpath = os.path.join(dl, f'{lic}__{d}__{lf}')
        if not os.path.exists(lpath):
            get(f'{RAW}{lic}/{d}/{lf}', lpath)
        meta['license_text'] = open(lpath, encoding='utf-8', errors='replace').read() if os.path.exists(lpath) else ''
        head = meta['license_text'].split('This Font Software is licensed')[0]
        # The OFL only stops a changed font from using a Reserved Font Name. Collect those names and only
        # treat this family as reserved when its own name uses one of them (e.g. Noto CJK reserves "Source").
        names = []
        for m in re.finditer(r'Reserved\s+Font\s+Names?\s*:?\s*((?:["“‘\'][^"”’\'\n]{1,60}["”’\']\s*(?:,|and|&)?\s*)+)', head, re.I):
            names += re.findall(r'["“‘\']([^"”’\'\n]{1,60})["”’\']', m.group(1))
        bare = re.search(r'Reserved\s+Font\s+Names?\s*:?\s*([A-Z][\w \-]{1,40})', head)
        if re.search(r'Reserved\s+Font\s+Name', head, re.I) and not names and bare:
            names.append(bare.group(1).strip())
        fam_l = re.sub(r'\s+', ' ', family.lower())
        meta['rfn_names'] = names
        meta['rfn'] = bool(re.search(r'Reserved\s+Font\s+Name', head, re.I)) and (
            not names or any(n.strip().lower() and (n.strip().lower() in fam_l or fam_l.split(' ')[0] in n.strip().lower().split(' ')) for n in names))
        return meta
    return None

def pick(meta, w, it):
    style = 'italic' if it else 'normal'
    c = [f for f in meta['fonts'] if f['style'] == style] or meta['fonts']
    for f in c:
        if '[' not in f['file'] and f['weight'] == w:
            return f['file'], None, w
    for f in c:
        if '[' in f['file']:
            ax = meta['axes'].get('wght')
            v = max(ax[0], min(ax[1], w)) if ax else None
            return f['file'], {'wght': v}, int(v) if v else f['weight']
    best = min(c, key=lambda f: abs(f['weight'] - w))
    return best['file'], None, best['weight']

def process(job):
    """Runs in a worker process: cut one face down and return woff2 bytes, the preview and its cmap."""
    try:
        path, pin, lang, sample, rfn, want_preview = job['path'], job['pin'], job['lang'], job['sample'], job['rfn'], job['preview']
        f = TTFont(path, lazy=False)
        for t in ('COLR', 'CBDT', 'sbix', 'SVG '):
            if t in f:
                return {'err': 'colour font'}
        if not rfn:
            o = subset.Options()
            o.layout_features = ['*']
            o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
            o.hinting = False
            o.desubroutinize = True
            o.notdef_outline = True
            o.glyph_names = False
            cmap = set(f.getBestCmap() or {})
            keep = cmap & wanted(lang)
            if not keep:
                return {'err': 'no characters for ' + lang}
            s = subset.Subsetter(o)
            s.populate(unicodes=sorted(keep))
            s.subset(f)
            if 'fvar' in f:
                lim = {a.axisTag: None for a in f['fvar'].axes}
                if pin and pin.get('wght') is not None and 'wght' in lim:
                    lim['wght'] = pin['wght']
                f = instancer.instantiateVariableFont(f, lim)
        elif 'fvar' in f and job['cjk']:
            return {'err': 'reserved font name: cannot cut a variable CJK font'}
        cm = sorted(f.getBestCmap() or {})
        b = io.BytesIO()
        f.flavor = 'woff2'
        f.save(b)
        out = {'woff2': b.getvalue(), 'cmap': cm}
        if want_preview:
            f.flavor = None
            raw = io.BytesIO(); f.save(raw); raw.seek(0)
            p = TTFont(raw)
            have = set(p.getBestCmap() or {})
            text = sample if all(ord(ch) in have or ch == ' ' for ch in sample) else ''.join(ch for ch in sample if ord(ch) in have) or 'Aa'
            o = subset.Options(); o.layout_features = ['*']; o.name_IDs = [1, 2]; o.hinting = False; o.notdef_outline = False
            s = subset.Subsetter(o); s.populate(text=text + ' '); s.subset(p)
            p.flavor = 'woff2'; pb = io.BytesIO(); p.save(pb)
            out['preview'] = pb.getvalue(); out['ptext'] = text
        return out
    except Exception as e:
        return {'err': f'{type(e).__name__}: {e}'[:300]}

def ranges(cps):
    out = []
    for c in cps:
        if out and c == out[-1][1] + 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return out

def scripts(cm, lang):
    s = set(cm)
    tags = []
    if all(ord(c) in s for c in 'AZaz'): tags.append('latin')
    if all(c in s for c in (0x627, 0x628, 0x644)):
        tags.append('arabic')
        if all(c in s for c in (0x67E, 0x686, 0x698, 0x6AF, 0x6A9, 0x6CC)): tags.append('persian')
    if all(c in s for c in (0x915, 0x93E, 0x94D)): tags.append('hi')
    if lang in CJK: tags.append(lang)
    if sum(1 for c in range(0x410, 0x450) if c in s) > 60: tags.append('cyrillic')
    return tags

def main():
    root, dl, report = sys.argv[1], sys.argv[2], sys.argv[3]
    os.makedirs(dl, exist_ok=True)
    out = os.path.join(root, 'fonts'); os.makedirs(os.path.join(out, 'f'), exist_ok=True)
    cands = [c for c in C if c[5] <= MAXPRIO.get(c[2], 3)]
    rep = {'missing': [], 'errors': [], 'dropped': [], 'fonts': []}
    print(f'{len(cands)} families', flush=True)
    with cf.ThreadPoolExecutor(12) as ex:
        metas = dict(zip([c[0] for c in cands], ex.map(lambda c: resolve(c[0], dl), cands)))
    jobs = []
    for fam, faces, lang, tags, desc, prio in cands:
        m = metas[fam]
        if not m or not m['fonts']:
            rep['missing'].append(fam); continue
        for k, spec in enumerate(faces.split(',')):
            it = spec.endswith('i'); w = int(spec.rstrip('i'))
            fn, pin, real = pick(m, w, it)
            jobs.append({'fam': fam, 'lang': lang, 'w': real, 'it': it, 'file': fn, 'pin': pin, 'meta': m, 'first': k == 0})
    def fetch(j):
        m = j['meta']; d = os.path.join(dl, m['dir']); os.makedirs(d, exist_ok=True)
        p = os.path.join(d, j['file'])
        if not os.path.exists(p) or os.path.getsize(p) < 1000:
            get(RAW + f"{m['lic']}/{m['dir']}/" + urllib.parse.quote(j['file']), p)
        j['path'] = p if os.path.exists(p) else None
        return j
    with cf.ThreadPoolExecutor(8) as ex:
        jobs = list(ex.map(fetch, jobs))
    print(f'downloaded {sum(1 for j in jobs if j["path"])}/{len(jobs)} files', flush=True)
    work = []
    for j in jobs:
        if not j['path']:
            rep['errors'].append([j['fam'], 'download failed']); continue
        work.append(j)
    res = {}
    with cf.ProcessPoolExecutor(4) as ex:
        futs = {ex.submit(process, {'path': j['path'], 'pin': j['pin'], 'lang': j['lang'], 'sample': SAMPLE[j['lang']],
                                    'rfn': j['meta']['rfn'], 'preview': j['first'], 'cjk': j['lang'] in CJK}): j for j in work}
        for n, fu in enumerate(cf.as_completed(futs)):
            j = futs[fu]; r = fu.result(); res[id(j)] = r
            print(f"[{n+1}/{len(work)}] {j['fam']} {j['w']}{'i' if j['it'] else ''}: " + (r.get('err') or f"{len(r['woff2'])//1024} KB"), flush=True)
    fams = {}
    for j in work:
        r = res[id(j)]
        if r.get('err'):
            rep['errors'].append([j['fam'], r['err']]); continue
        fams.setdefault(j['fam'], []).append((j, r))
    spec = {c[0]: c for c in cands}
    # budget for CJK languages
    for lang, cap in BUDGET.items():
        fl = [f for f in fams if spec[f][2] == lang]
        tot = lambda: sum(len(r['woff2']) for f in fl for _, r in fams[f])
        for f in sorted(fl, key=lambda f: (-spec[f][5], -sum(len(r['woff2']) for _, r in fams[f]))):
            if tot() <= cap: break
            if spec[f][5] == 1: continue
            rep['dropped'].append([f, sum(len(r['woff2']) for _, r in fams[f]) // 1024]); fl.remove(f); del fams[f]
    cat, prev, lic = [], {}, []
    old = set(os.listdir(os.path.join(out, 'f')))
    written = set()
    for fam, items in fams.items():
        _, faces, lang, tags, desc, prio = spec[fam]
        i0 = fid(fam); face_out = []
        items.sort(key=lambda t: (not t[0]['first'], t[0]['w'], t[0]['it']))
        for j, r in items:
            fn = f"{i0}-{j['w']}{'i' if j['it'] else ''}"
            js = 'KFONT("%s","%s");\n' % (fn, base64.b64encode(r['woff2']).decode())
            open(os.path.join(out, 'f', fn + '.js'), 'w', encoding='ascii', newline='\n').write(js)
            written.add(fn + '.js')
            face_out.append({'w': j['w'], 'i': 1 if j['it'] else 0, 'file': fn, 'kb': round(len(js) / 1024)})
        j0, r0 = items[0]
        cm = r0['cmap']
        entry = {'id': i0, 'f': fam, 'faces': face_out, 'lang': lang, 's': scripts(cm, lang), 't': tags.split(), 'd': desc,
                 'sample': r0.get('ptext') or SAMPLE[lang], 'p': prio, 'lic': j0['meta']['lic'].upper()}
        if lang in CJK:
            st = set(SETS[lang]); have = set(cm)
            entry['set'] = lang
            entry['miss'] = ''.join(ch for ch in SETS[lang] if ord(ch) not in have)
            entry['cov'] = ranges([c for c in cm if chr(c) not in st])
        else:
            entry['set'] = None; entry['miss'] = ''; entry['cov'] = ranges(cm)
        cat.append(entry)
        if r0.get('preview'):
            prev[i0] = base64.b64encode(r0['preview']).decode()
        m = j0['meta']
        cps = sorted({f['copyright'] for f in m['fonts'] if f['copyright']})
        lic.append(f"{fam}\n  Licence: {'SIL Open Font License 1.1' if m['lic']=='ofl' else 'Apache License 2.0' if m['lic']=='apache' else 'Ubuntu Font Licence 1.0'}"
                   + f"\n  Source: https://github.com/google/fonts/tree/main/{m['lic']}/{m['dir']}\n"
                   + ''.join(f'  {c}\n' for c in cps)
                   + ('  Note: this font has a Reserved Font Name, so it is included whole and unchanged (only packed as WOFF2).\n' if m['rfn'] else '  Changes: only the characters listed in the app were kept, one weight was taken from the variable font where needed, and it was packed as WOFF2.\n'))
        rep['fonts'].append([fam, lang, prio, sum(f['kb'] for f in face_out)])
    for f in old - written:
        if f.endswith('.js'):
            os.remove(os.path.join(out, 'f', f))
    order = {'latin': 0, 'arabic': 1, 'persian': 2, 'zh': 3, 'zht': 4, 'ja': 5, 'ko': 6, 'hi': 7}
    cat.sort(key=lambda e: (order[e['lang']], e['p'], e['f'].lower()))
    sets = {k: ''.join(v) for k, v in SETS.items()}
    open(os.path.join(out, 'catalog.js'), 'w', encoding='utf-8', newline='\n').write(
        '/* Khalass font library: generated by fontbuild.py. Fonts from github.com/google/fonts; see LICENSES.txt */\n'
        'window.KF_CATALOG=' + json.dumps({'v': 1, 'sets': sets, 'fonts': cat}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(out, 'previews.js'), 'w', encoding='ascii', newline='\n').write(
        'KFPREV(' + json.dumps(prev, separators=(',', ':')) + ');\n')
    ofl = next((metas[f]['license_text'] for f in metas if metas[f] and metas[f]['lic'] == 'ofl' and 'PREAMBLE' in metas[f]['license_text']), '')
    ofl = ofl[ofl.find('This Font Software is licensed'):] if ofl else ''
    apa = next((metas[f]['license_text'] for f in metas if metas[f] and metas[f]['lic'] == 'apache' and fams.get(f)), '')
    open(os.path.join(out, 'LICENSES.txt'), 'w', encoding='utf-8', newline='\n').write(
        'Fonts in the Khalass font library\n=================================\n\n'
        'Every font here is free and open source. The makers and licences are listed below,\n'
        'followed by the full licence texts. The fonts may be used, shared and changed under these licences,\n'
        'and may not be sold on their own.\n\n' + '\n'.join(lic)
        + '\n\n---------------------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1\n\n' + ofl
        + ('\n\n---------------------------------------------------------------------\nApache License 2.0\n\n' + apa if apa else ''))
    tot = sum(os.path.getsize(os.path.join(out, 'f', f)) for f in written)
    rep['total_mb'] = round(tot / 1e6, 1)
    rep['per_lang_mb'] = {}
    for e in cat:
        rep['per_lang_mb'][e['lang']] = round(rep['per_lang_mb'].get(e['lang'], 0) + sum(f['kb'] for f in e['faces']) / 1000, 1)
    rep['families'] = len(cat); rep['faces'] = len(written)
    rep['catalog_kb'] = os.path.getsize(os.path.join(out, 'catalog.js')) // 1024
    rep['previews_kb'] = os.path.getsize(os.path.join(out, 'previews.js')) // 1024
    json.dump(rep, open(report, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('DONE', json.dumps({k: rep[k] for k in ('families', 'faces', 'total_mb', 'per_lang_mb', 'catalog_kb', 'previews_kb')}), flush=True)
    print('missing:', rep['missing'], flush=True)
    print('errors:', rep['errors'], flush=True)
    print('dropped:', rep['dropped'], flush=True)

if __name__ == '__main__':
    main()
