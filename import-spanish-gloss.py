"""Build approximate Spanish Hebrew glosses from RV1865 Strong mappings.
Inputs: STEP-derived original-language.json and CC0 rv1865_strongs_mappings.csv.
See README for provenance, matching limitations and source labels.
"""
import csv, json, re
from collections import Counter, defaultdict
from pathlib import Path

root = Path(__file__).resolve().parent
books = json.loads((root / 'kjv-source.json').read_text(encoding='utf-8'))['books']
book_ids = {book['englishName']: i + 1 for i, book in enumerate(books)}
contexts = defaultdict(lambda: defaultdict(list))
frequent = defaultdict(Counter)
with (root / 'spanish-gloss-source/rv1865_strongs_mappings.csv').open(encoding='utf-8-sig', newline='') as handle:
    for row in csv.DictReader(handle):
        strong = row['strongs_number']
        if row['testament'] != 'OT' or not re.fullmatch(r'H\d+', strong):
            continue
        book = book_ids.get(row['book'])
        if not book:
            raise ValueError(f"Unknown book {row['book']}")
        number, word = int(strong[1:]), row['word'].strip()
        if word:
            contexts[f"{book}.{int(row['chapter'])}.{int(row['verse'])}"][number].append(word)
            frequent[number][word.casefold()] += 1

# Small original translations of STEP's frequent grammatical labels.
manual = {
 '<obj.>': 'marca de objeto directo', 'and/ <obj.>': 'y/ marca de objeto directo',
 'to': 'a / hacia', 'for': 'para / por', 'which': 'que / cual', 'all': 'todo',
 'on': 'sobre', 'that': 'que', '<the>/ this': 'este / esta', 'and/ he said': 'y/ dijo',
 '[the] son of': 'hijo de', 'thus': 'así', 'who': 'quien', 'if': 'si', 'with': 'con',
 'you': 'tú / usted', 'to/ him': 'a/ él', '<to>/ saying': 'diciendo', 'to/ me': 'a/ mí',
 'until': 'hasta', 'and/ it was': 'y/ fue', 'to/ you': 'a/ ti / usted', 'and/ all': 'y/ todo',
 'from': 'de / desde', 'this': 'esto / este', 'there': 'allí', 'he': 'él', 'to/ them': 'a/ ellos',
 'every': 'cada', '<obj.>/ them': 'a/ ellos (objeto directo)', '<the>/ that': 'aquel / aquella',
 'just/ as': 'tal/ como', 'it': 'ello', 'please': 'por favor', 'and/ to': 'y/ a',
 'to <the>/ you': 'a/ ti', '<obj.>/ you': 'a/ ti (objeto directo)', 'one': 'uno',
 'what?': '¿qué?', 'they': 'ellos', 'to <the>/ him': 'a/ él', 'over': 'sobre', 'and/ on': 'y/ sobre',
 '<to>/ before': 'ante', 'and/ it will be': 'y/ será', 'whom': 'a quien', 'or': 'o',
 'and/ if': 'y/ si', '<obj.>/ it': 'lo (objeto directo)', 'into': 'hacia / en',
 'not': 'no', 'and/ not': 'y/ no', 'I': 'yo', 'we': 'nosotros', 'therefore': 'por lo tanto',
 'in/ beginning': 'en/ principio', '<it> was': 'era / estaba', 'let it be': 'sea / haya',
 'and/ there was': 'y/ hubo', '[the] surface of': 'superficie de',
 'the/ heavens': 'los/ cielos', 'the/ earth': 'la/ tierra',
 'Yahweh': 'Yahvé / Jehová', 'to/ Yahweh': 'a/ Yahvé', 'O Yahweh': 'oh Yahvé',
 'Israel': 'Israel', 'Judah': 'Judá', 'David': 'David', 'Moses': 'Moisés',
 'Egypt': 'Egipto', 'Jerusalem': 'Jerusalén', 'Jacob': 'Jacob', 'Aaron': 'Aarón',
 'Solomon': 'Salomón', 'Pharaoh': 'faraón', 'Babylon': 'Babilonia', 'Joshua': 'Josué',
 'the/ king': 'el/ rey', '[the] king of': 'rey de', 'the/ people': 'el/ pueblo',
 '[the] people of': 'pueblo de', '[the] house of': 'casa de', 'the/ house': 'la/ casa',
 '[the] land of': 'tierra de', 'in/ [the] land of': 'en/ tierra de', 'the/ land': 'la/ tierra',
 'may not': 'no', 'he says': 'él dice', 'God/ your': 'Dios/ tuyo', 'also': 'también',
 '[the] descendants of': 'descendientes de', '[the] sons of': 'hijos de',
 '[the] utterance of': 'declaración de', '<the>/ God': 'Dios', '[the] God of': 'Dios de',
 'the/ priest': 'el/ sacerdote', '[the] Lord': 'Señor', 'and/ there!': 'y/ he aquí',
 'here!': '¡aquí!', 'there!': '¡he aquí!', 'year[s]': 'año[s]', 'the/ city': 'la/ ciudad',
 'great': 'grande', 'after': 'después', 'and/ they said': 'y/ dijeron', 'again': 'otra vez',
 'hundred<s>': 'cien / cientos', 'and/ you': 'y/ tú', '<obj.>/ him': 'a/ él (objeto directo)',
 'who?': '¿quién?', 'and/ he went': 'y/ fue', 'on/ it': 'sobre/ ello',
 '<the>/ these': 'estos / estas', 'ten': 'diez', 'days': 'días',
 'and/ also': 'y/ también', 'of hosts': 'de los ejércitos', 'these': 'estos / estas',
 'seven': 'siete', 'on the/ day': 'en el/ día', 'the/ day': 'el/ día', 'three': 'tres',
 'with/ you': 'contigo / con ustedes', 'and/ I': 'y/ yo', 'son/ his': 'hijo/ suyo',
 'gold': 'oro', 'a man': 'un hombre', 'on/ you': 'sobre/ ti / ustedes',
 'to <the>/ them': 'a/ ellos', 'there not': 'no hay', '[the] word of': 'palabra de',
 'where': 'donde / dónde', 'to <the>/ me': 'a/ mí', 'humankind': 'humanidad',
 'with/ him': 'con/ él', 'two': 'dos', 'and/ he spoke': 'y/ habló', 'this/ day': 'este/ día',
 'in/ all': 'en/ todo', 'thousand': 'mil', 'and/ he': 'y/ él', '[the] Philistines': 'los filisteos',
}
original = json.loads((root / 'original-language.json').read_text(encoding='utf-8'))['he']
output, stats = {}, Counter()
for verse_id, words in original.items():
    local = contexts.get(verse_id, {})
    roots = [int(re.search(r'\{H(\d+)', word[3]).group(1)) for word in words]
    occurrences = Counter(roots)
    translated = []
    for word, strong in zip(words, roots):
        options = local.get(strong, [])
        if word[2] in manual:
            translated.append([manual[word[2]], 'manual'])
            stats['manual'] += 1
        elif occurrences[strong] == 1 and len(options) == 1:
            translated.append([options[0], 'context'])
            stats['context'] += 1
        elif frequent.get(strong) and frequent[strong].most_common(1)[0][1] >= 2:
            translated.append([frequent[strong].most_common(1)[0][0], 'frequent'])
            stats['frequent'] += 1
        else:
            translated.append(None)
            stats['missing'] += 1
    output[verse_id] = translated
(root / 'hebrew-spanish.json').write_text(json.dumps(output, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(dict(stats))
