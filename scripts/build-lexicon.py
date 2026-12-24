#!/usr/bin/env python3
"""Generate the Sanskrit noun/verb lexicon used by Śabdaviveka."""

from __future__ import annotations

import json
from pathlib import Path

# Compact rows:
# id, word, iast, type, english, gender_or_dhatu, dhatu_iast_or_empty, icon, hint, example_sa, example_iast, example_en, extra_note

LEVELS = [
    {
        "level": 1,
        "theme": "gṛha",
        "themeLabel": "Home",
        "themeSa": "गृहम्",
        "rows": [
            ("grha", "गृहम्", "gṛham", "noun", "house", "n", "", "home", "A dwelling; neuter nominative singular.", "बालकः गृहे वसति।", "bālakaḥ gṛhe vasati.", "The boy lives in the house.", ""),
            ("dvara", "द्वारम्", "dvāram", "noun", "door", "n", "", "door", "An entrance; neuter noun.", "द्वारम् उद्घाटय।", "dvāram udghāṭaya.", "Open the door.", ""),
            ("vatayana", "वातायनम्", "vātāyanam", "noun", "window", "n", "", "window", "A window that lets in air and light.", "वातायनम् उद्घाटितम् अस्ति।", "vātāyanam udghāṭitam asti.", "The window is open.", ""),
            ("asandi", "आसन्दी", "āsandī", "noun", "chair", "f", "", "chair", "A seat; feminine noun ending in ī.", "आसन्दी गृहे अस्ति।", "āsandī gṛhe asti.", "The chair is in the house.", ""),
            ("utpithika", "उत्पीठिका", "utpīṭhikā", "noun", "table", "f", "", "table", "A table; feminine noun.", "पुस्तकम् उत्पीठिकायाम् अस्ति।", "pustakam utpīṭhikāyām asti.", "The book is on the table.", ""),
            ("dipa", "दीपः", "dīpaḥ", "noun", "lamp", "m", "", "lamp", "A lamp; masculine noun with visarga.", "दीपः प्रकाशते।", "dīpaḥ prakāśate.", "The lamp shines.", ""),
            ("sayya", "शय्या", "śayyā", "noun", "bed", "f", "", "bed", "A bed; feminine noun.", "शय्या कक्षे अस्ति।", "śayyā kakṣe asti.", "The bed is in the room.", ""),
            ("pustaka", "पुस्तकम्", "pustakam", "noun", "book", "n", "", "book", "A book; neuter noun.", "अहं पुस्तकम् पठामि।", "ahaṃ pustakam paṭhāmi.", "I read a book.", ""),
            ("jala", "जलम्", "jalam", "noun", "water", "n", "", "water", "Water; neuter noun.", "जलम् शीतलम् अस्ति।", "jalam śītalam asti.", "The water is cool.", ""),
            ("anna", "अन्नम्", "annam", "noun", "food", "n", "", "food", "Food or grain; neuter noun.", "अन्नम् स्वादु अस्ति।", "annam svādu asti.", "The food is tasty.", ""),
            ("mitra", "मित्रम्", "mitram", "noun", "friend", "n", "", "friend", "A friend; neuter noun even when referring to a person.", "मम मित्रम् आगच्छति।", "mama mitram āgacchati.", "My friend is coming.", ""),
            ("parivara", "परिवारः", "parivāraḥ", "noun", "family", "m", "", "family", "Family; masculine noun.", "परिवारः गृहे अस्ति।", "parivāraḥ gṛhe asti.", "The family is at home.", ""),
            ("balaka", "बालकः", "bālakaḥ", "noun", "boy", "m", "", "person", "A boy; masculine a-stem noun.", "बालकः क्रीडति।", "bālakaḥ krīḍati.", "The boy plays.", ""),
            ("pathati", "पठति", "paṭhati", "verb", "reads", "पठ्", "paṭh", "read", "Present tense, 3rd person singular of √पठ्.", "छात्रा पुस्तकं पठति।", "chātrā pustakaṃ paṭhati.", "The student reads a book.", "Related noun: पाठः (lesson)."),
            ("likhati", "लिखति", "likhati", "verb", "writes", "लिख्", "likh", "write", "Present tense, 3rd person singular of √लिख्.", "बालकः पत्रं लिखति।", "bālakaḥ patraṃ likhati.", "The boy writes a letter.", ""),
            ("gacchati", "गच्छति", "gacchati", "verb", "goes", "गम्", "gam", "walk", "Present of √गम्; the root गम् becomes गच्छ्.", "सा विद्यालयं गच्छति।", "sā vidyālayaṃ gacchati.", "She goes to school.", ""),
            ("khadati", "खादति", "khādati", "verb", "eats", "खाद्", "khād", "eat", "Present of √खाद्, a common verb of eating.", "बालकः फलम् खादति।", "bālakaḥ phalam khādati.", "The boy eats fruit.", "Do not confuse with the noun भोजनम् (a meal)."),
            ("pibati", "पिबति", "pibati", "verb", "drinks", "पा", "pā", "water", "Present of √पा; the root becomes पिब्.", "सः जलं पिबति।", "saḥ jalaṃ pibati.", "He drinks water.", ""),
            ("svapiti", "स्वपिति", "svapiti", "verb", "sleeps", "स्वप्", "svap", "sleep", "Present of √स्वप्, a class 2 verb.", "बालिका रात्रौ स्वपिति।", "bālikā rātrau svapiti.", "The girl sleeps at night.", "Related noun: निद्रा (sleep)."),
            ("kridati", "क्रीडति", "krīḍati", "verb", "plays", "क्रीड्", "krīḍ", "play", "Present of √क्रीड्.", "मित्राणि क्रीडन्ति।", "mitrāṇi krīḍanti.", "The friends play.", "Related noun: क्रीडा (a game)."),
            ("pashyati", "पश्यति", "paśyati", "verb", "sees", "दृश्", "dṛś", "see", "Present of √दृश्; the root is replaced by पश्य्.", "सः चन्द्रं पश्यति।", "saḥ candraṃ paśyati.", "He sees the moon.", ""),
            ("shrinoti", "शृणोति", "śṛṇoti", "verb", "hears", "श्रु", "śru", "listen", "Present of √श्रु, a class 5 verb.", "छात्रा गीतं शृणोति।", "chātrā gītaṃ śṛṇoti.", "The student hears a song.", ""),
            ("vadati", "वदति", "vadati", "verb", "speaks", "वद्", "vad", "speak", "Present of √वद्.", "शिक्षकः सत्यं वदति।", "śikṣakaḥ satyaṃ vadati.", "The teacher speaks the truth.", ""),
            ("upavishati", "उपविशति", "upaviśati", "verb", "sits", "विश्", "viś", "chair", "Present of उप + √विश्, to sit down.", "गुरुः आसन्द्याम् उपविशति।", "guruḥ āsandyām upaviśati.", "The teacher sits on the chair.", ""),
            ("tishthati", "तिष्ठति", "tiṣṭhati", "verb", "stands", "स्था", "sthā", "person", "Present of √स्था; the root becomes तिष्ठ्.", "वृक्षः वने तिष्ठति।", "vṛkṣaḥ vane tiṣṭhati.", "The tree stands in the forest.", ""),
            ("dhavati", "धावति", "dhāvati", "verb", "runs", "धाव्", "dhāv", "run", "Present of √धाव्.", "अश्वः मार्गे धावति।", "aśvaḥ mārge dhāvati.", "The horse runs on the road.", ""),
        ],
    },
    {
        "level": 2,
        "theme": "vidyālaya",
        "themeLabel": "School",
        "themeSa": "विद्यालयः",
        "rows": [
            ("vidyalaya", "विद्यालयः", "vidyālayaḥ", "noun", "school", "m", "", "school", "A place of learning; masculine compound.", "विद्यालयः नगरे अस्ति।", "vidyālayaḥ nagare asti.", "The school is in the city.", ""),
            ("shikshaka", "शिक्षकः", "śikṣakaḥ", "noun", "teacher", "m", "", "person", "A teacher; masculine noun.", "शिक्षकः पाठं कथयति।", "śikṣakaḥ pāṭhaṃ kathayati.", "The teacher explains the lesson.", ""),
            ("chatra", "छात्रा", "chātrā", "noun", "female student", "f", "", "person", "A female student; feminine noun.", "छात्रा प्रश्नं पृच्छति।", "chātrā praśnaṃ pṛcchati.", "The student asks a question.", ""),
            ("patha", "पाठः", "pāṭhaḥ", "noun", "lesson", "m", "", "book", "A lesson or reading; masculine noun.", "अद्य पाठः सरलः अस्ति।", "adya pāṭhaḥ saralaḥ asti.", "Today's lesson is easy.", "Related verb: पठति (reads)."),
            ("prashna", "प्रश्नः", "praśnaḥ", "noun", "question", "m", "", "question", "A question; masculine noun.", "प्रश्नः कठिनः अस्ति।", "praśnaḥ kaṭhinaḥ asti.", "The question is difficult.", ""),
            ("uttara", "उत्तरम्", "uttaram", "noun", "answer", "n", "", "write", "An answer; neuter noun.", "उत्तरम् सत्यम् अस्ति।", "uttaram satyam asti.", "The answer is true.", ""),
            ("lekhani", "लेखनी", "lekhanī", "noun", "pen", "f", "", "write", "A pen or writing instrument; feminine.", "लेखनी उत्पीठिकायाम् अस्ति।", "lekhanī utpīṭhikāyām asti.", "The pen is on the table.", ""),
            ("phalaka", "फलकम्", "phalakam", "noun", "board", "n", "", "school", "A board or tablet; neuter noun.", "शिक्षकः फलके लिखति।", "śikṣakaḥ phalake likhati.", "The teacher writes on the board.", ""),
            ("pariksha", "परीक्षा", "parīkṣā", "noun", "examination", "f", "", "school", "An examination; feminine noun.", "परीक्षा श्वः भविष्यति।", "parīkṣā śvaḥ bhaviṣyati.", "The examination will be tomorrow.", ""),
            ("jnana", "ज्ञानम्", "jñānam", "noun", "knowledge", "n", "", "thought", "Knowledge; neuter noun from √ज्ञा.", "ज्ञानम् बलम् अस्ति।", "jñānam balam asti.", "Knowledge is strength.", "Related verb: जानाति (knows)."),
            ("bhasha", "भाषा", "bhāṣā", "noun", "language", "f", "", "speak", "Language or speech; feminine noun.", "संस्कृतभाषा मधुरा अस्ति।", "saṃskṛtabhāṣā madhurā asti.", "The Sanskrit language is sweet.", ""),
            ("vyakarana", "व्याकरणम्", "vyākaraṇam", "noun", "grammar", "n", "", "grammar", "Grammar; neuter noun.", "व्याकरणम् भाषायाः मूलम्।", "vyākaraṇam bhāṣāyāḥ mūlam.", "Grammar is the root of language.", ""),
            ("pustakalaya", "पुस्तकालयः", "pustakālayaḥ", "noun", "library", "m", "", "book", "A library; masculine compound of पुस्तक + आलय.", "पुस्तकालये बहूनि पुस्तकानि सन्ति।", "pustakālaye bahūni pustakāni santi.", "There are many books in the library.", ""),
            ("shikshate", "शिक्षते", "śikṣate", "verb", "learns", "शिक्ष्", "śikṣ", "read", "Ātmanepada present of √शिक्ष्.", "बालकः संस्कृतं शिक्षते।", "bālakaḥ saṃskṛtaṃ śikṣate.", "The boy learns Sanskrit.", ""),
            ("adhyapayati", "अध्यापयति", "adhyāpayati", "verb", "teaches", "इ", "i", "school", "Causative of अधि + √इ, to cause to learn.", "आचार्यः छात्रान् अध्यापयति।", "ācāryaḥ chātrān adhyāpayati.", "The teacher teaches the students.", ""),
            ("smarati", "स्मरति", "smarati", "verb", "remembers", "स्मृ", "smṛ", "thought", "Present of √स्मृ.", "सा पाठं स्मरति।", "sā pāṭhaṃ smarati.", "She remembers the lesson.", ""),
            ("chintayati", "चिन्तयति", "cintayati", "verb", "thinks", "चिन्त्", "cint", "thought", "Present of √चिन्त्, a class 10 verb.", "मुनिः सत्यं चिन्तयति।", "muniḥ satyaṃ cintayati.", "The sage thinks about truth.", "Related noun: विचारः (a thought)."),
            ("prcchati", "पृच्छति", "pṛcchati", "verb", "asks", "प्रच्छ्", "pracch", "question", "Present of √प्रच्छ्; the root becomes पृच्छ्.", "छात्रः गुरुं पृच्छति।", "chātraḥ guruṃ pṛcchati.", "The student asks the teacher.", "Related noun: प्रश्नः (a question)."),
            ("kathayati", "कथयति", "kathayati", "verb", "tells", "कथ्", "kath", "speak", "Present of √कथ्.", "माता कथां कथयति।", "mātā kathāṃ kathayati.", "Mother tells a story.", "Related noun: कथा (a story)."),
            ("avagacchati", "अवगच्छति", "avagacchati", "verb", "understands", "गम्", "gam", "thought", "Present of अव + √गम्, to understand.", "छात्रा व्याकरणम् अवगच्छति।", "chātrā vyākaraṇam avagacchati.", "The student understands grammar.", ""),
            ("abhyasyati", "अभ्यस्यति", "abhyasyati", "verb", "practices", "अस्", "as", "write", "Present of अभि + √अस्, to practice.", "गायकः गीतम् अभ्यस्यति।", "gāyakaḥ gītam abhyasyati.", "The singer practices the song.", ""),
            ("ganayati", "गणयति", "gaṇayati", "verb", "counts", "गण्", "gaṇ", "school", "Present of √गण्.", "बालकः फलानि गणयति।", "bālakaḥ phalāni gaṇayati.", "The boy counts the fruits.", ""),
            ("gayati", "गायति", "gāyati", "verb", "sings", "गै", "gai", "speak", "Present of √गै.", "बालिका मधुरं गायति।", "bālikā madhuraṃ gāyati.", "The girl sings sweetly.", "Related noun: गीतम् (a song)."),
            ("nrtyati", "नृत्यति", "nṛtyati", "verb", "dances", "नृत्", "nṛt", "play", "Present of √नृत्.", "नर्तकी रङ्गे नृत्यति।", "nartakī raṅge nṛtyati.", "The dancer dances on the stage.", ""),
            ("citrayati", "चित्रयति", "citrayati", "verb", "draws", "चित्र्", "citr", "write", "Present of √चित्र्, to draw or paint.", "छात्रः चित्रं चित्रयति।", "chātraḥ citraṃ citrayati.", "The student draws a picture.", ""),
            ("arabhate", "आरभते", "ārabhate", "verb", "begins", "रभ्", "rabh", "play", "Ātmanepada present of आ + √रभ्.", "परीक्षा प्रातः आरभते।", "parīkṣā prātaḥ ārabhate.", "The examination begins in the morning.", ""),
        ],
    },
    {
        "level": 3,
        "theme": "āhāra",
        "themeLabel": "Food & body",
        "themeSa": "आहारः",
        "rows": [
            ("phala", "फलम्", "phalam", "noun", "fruit", "n", "", "food", "Fruit; neuter noun.", "फलम् मधुरम् अस्ति।", "phalam madhuram asti.", "The fruit is sweet.", ""),
            ("dugdha", "दुग्धम्", "dugdham", "noun", "milk", "n", "", "food", "Milk; neuter noun.", "बालकः दुग्धं पिबति।", "bālakaḥ dugdhaṃ pibati.", "The boy drinks milk.", ""),
            ("odana", "ओदनः", "odanaḥ", "noun", "cooked rice", "m", "", "food", "Boiled rice; masculine noun.", "ओदनः उष्णः अस्ति।", "odanaḥ uṣṇaḥ asti.", "The rice is hot.", ""),
            ("shaka", "शाकः", "śākaḥ", "noun", "vegetable", "m", "", "food", "A vegetable; masculine noun.", "शाकः हरितः अस्ति।", "śākaḥ haritaḥ asti.", "The vegetable is green.", ""),
            ("lavana", "लवणम्", "lavaṇam", "noun", "salt", "n", "", "food", "Salt; neuter noun.", "लवणम् अन्ने अस्ति।", "lavaṇam anne asti.", "There is salt in the food.", ""),
            ("madhu", "मधु", "madhu", "noun", "honey", "n", "", "food", "Honey; neuter u-stem noun.", "मधु मधुरम् अस्ति।", "madhu madhuram asti.", "Honey is sweet.", ""),
            ("sharira", "शरीरम्", "śarīram", "noun", "body", "n", "", "person", "The body; neuter noun.", "शरीरम् स्वस्थम् अस्ति।", "śarīram svastham asti.", "The body is healthy.", ""),
            ("hasta", "हस्तः", "hastaḥ", "noun", "hand", "m", "", "person", "A hand; masculine noun.", "हस्तः शुद्धः अस्ति।", "hastaḥ śuddhaḥ asti.", "The hand is clean.", ""),
            ("netra", "नेत्रम्", "netram", "noun", "eye", "n", "", "see", "An eye; neuter noun.", "नेत्रम् पश्यति।", "netram paśyati.", "The eye sees.", "The eye is a noun; seeing is the verb पश्यति."),
            ("mukha", "मुखम्", "mukham", "noun", "mouth", "n", "", "speak", "Mouth or face; neuter noun.", "मुखं प्रक्षालय।", "mukhaṃ prakṣālaya.", "Wash the face.", ""),
            ("hrdaya", "हृदयम्", "hṛdayam", "noun", "heart", "n", "", "person", "The heart; neuter noun.", "हृदयं स्पन्दते।", "hṛdayaṃ spandate.", "The heart beats.", ""),
            ("bhojana", "भोजनम्", "bhojanam", "noun", "meal", "n", "", "eat", "A meal; neuter verbal noun from √भुज्.", "भोजनम् सिद्धम् अस्ति।", "bhojanam siddham asti.", "The meal is ready.", "This is a noun. The related verb is भुङ्क्ते (eats)."),
            ("rasa", "रसः", "rasaḥ", "noun", "taste", "m", "", "food", "Taste, juice, or aesthetic flavor; masculine noun.", "फलस्य रसः मधुरः।", "phalasya rasaḥ madhuraḥ.", "The fruit's taste is sweet.", ""),
            ("bhunkte", "भुङ्क्ते", "bhuṅkte", "verb", "eats", "भुज्", "bhuj", "eat", "Ātmanepada present of √भुज्.", "सा भोजनं भुङ्क्ते।", "sā bhojanaṃ bhuṅkte.", "She eats the meal.", "Related noun: भोजनम् (a meal)."),
            ("pacati", "पचति", "pacati", "verb", "cooks", "पच्", "pac", "food", "Present of √पच्.", "माता अन्नं पचति।", "mātā annaṃ pacati.", "Mother cooks food.", ""),
            ("svadate", "स्वदते", "svadate", "verb", "tastes", "स्वद्", "svad", "food", "Ātmanepada present of √स्वद्.", "मधु मधुरं स्वदते।", "madhu madhuraṃ svadate.", "Honey tastes sweet.", ""),
            ("jighrati", "जिघ्रति", "jighrati", "verb", "smells", "घ्रा", "ghrā", "food", "Present of √घ्रा; the root becomes जिघ्र्.", "बालकः पुष्पं जिघ्रति।", "bālakaḥ puṣpaṃ jighrati.", "The boy smells the flower.", ""),
            ("sprshati", "स्पृशति", "spṛśati", "verb", "touches", "स्पृश्", "spṛś", "person", "Present of √स्पृश्.", "सः जलं स्पृशति।", "saḥ jalaṃ spṛśati.", "He touches the water.", ""),
            ("shvasiti", "श्वसिति", "śvasiti", "verb", "breathes", "श्वस्", "śvas", "person", "Present of √श्वस्.", "जीवः श्वसिति।", "jīvaḥ śvasiti.", "The living being breathes.", ""),
            ("jivati", "जीवति", "jīvati", "verb", "lives", "जीव्", "jīv", "person", "Present of √जीव्.", "मत्स्यः जले जीवति।", "matsyaḥ jale jīvati.", "The fish lives in water.", ""),
            ("kshudhyati", "क्षुध्यति", "kṣudhyati", "verb", "is hungry", "क्षुध्", "kṣudh", "eat", "Present of √क्षुध्.", "बालकः सायं क्षुध्यति।", "bālakaḥ sāyaṃ kṣudhyati.", "The boy is hungry in the evening.", ""),
            ("trshyati", "तृष्यति", "tṛṣyati", "verb", "is thirsty", "तृष्", "tṛṣ", "water", "Present of √तृष्.", "पथिकः तृष्यति।", "pathikaḥ tṛṣyati.", "The traveler is thirsty.", ""),
            ("snati", "स्नाति", "snāti", "verb", "bathes", "स्ना", "snā", "water", "Present of √स्ना.", "सा प्रातः स्नाति।", "sā prātaḥ snāti.", "She bathes in the morning.", ""),
            ("jagarti", "जागर्ति", "jāgarti", "verb", "wakes", "जागृ", "jāgṛ", "sleep", "Present of √जागृ.", "मुनिः प्रातः जागर्ति।", "muniḥ prātaḥ jāgarti.", "The sage wakes in the morning.", ""),
            ("roditi", "रोदिति", "roditi", "verb", "cries", "रुद्", "rud", "person", "Present of √रुद्.", "शिशुः रोदिति।", "śiśuḥ roditi.", "The infant cries.", ""),
            ("hasati", "हसति", "hasati", "verb", "laughs", "हस्", "has", "person", "Present of √हस्.", "मित्रं हसति।", "mitraṃ hasati.", "The friend laughs.", ""),
        ],
    },
    {
        "level": 4,
        "theme": "yātrā",
        "themeLabel": "Travel & nature",
        "themeSa": "यात्रा",
        "rows": [
            ("marga", "मार्गः", "mārgaḥ", "noun", "road", "m", "", "travel", "A road or path; masculine noun.", "मार्गः दीर्घः अस्ति।", "mārgaḥ dīrghaḥ asti.", "The road is long.", ""),
            ("nagara", "नगरम्", "nagaram", "noun", "city", "n", "", "travel", "A city; neuter noun.", "नगरम् विशालम् अस्ति।", "nagaram viśālam asti.", "The city is vast.", ""),
            ("grama", "ग्रामः", "grāmaḥ", "noun", "village", "m", "", "home", "A village; masculine noun.", "ग्रामः नद्याः समीपे अस्ति।", "grāmaḥ nadyāḥ samīpe asti.", "The village is near the river.", ""),
            ("nadi", "नदी", "nadī", "noun", "river", "f", "", "water", "A river; feminine ī-stem noun.", "नदी वेगेन वहति।", "nadī vegena vahati.", "The river flows swiftly.", ""),
            ("parvata", "पर्वतः", "parvataḥ", "noun", "mountain", "m", "", "nature", "A mountain; masculine noun.", "पर्वतः उन्नतः अस्ति।", "parvataḥ unnataḥ asti.", "The mountain is high.", ""),
            ("vana", "वनम्", "vanam", "noun", "forest", "n", "", "nature", "A forest; neuter noun.", "वनं हरितम् अस्ति।", "vanaṃ haritam asti.", "The forest is green.", ""),
            ("vrksha", "वृक्षः", "vṛkṣaḥ", "noun", "tree", "m", "", "nature", "A tree; masculine noun.", "वृक्षः फलानि ददाति।", "vṛkṣaḥ phalāni dadāti.", "The tree gives fruit.", ""),
            ("pushpa", "पुष्पम्", "puṣpam", "noun", "flower", "n", "", "nature", "A flower; neuter noun.", "पुष्पं सुन्दरम् अस्ति।", "puṣpaṃ sundaram asti.", "The flower is beautiful.", ""),
            ("surya", "सूर्यः", "sūryaḥ", "noun", "sun", "m", "", "nature", "The sun; masculine noun.", "सूर्यः पूर्वस्यां दिशि उदेति।", "sūryaḥ pūrvasyāṃ diśi udeti.", "The sun rises in the east.", ""),
            ("candra", "चन्द्रः", "candraḥ", "noun", "moon", "m", "", "nature", "The moon; masculine noun.", "चन्द्रः रात्रौ प्रकाशते।", "candraḥ rātrau prakāśate.", "The moon shines at night.", ""),
            ("akasha", "आकाशः", "ākāśaḥ", "noun", "sky", "m", "", "nature", "The sky; masculine noun.", "आकाशः नीलः अस्ति।", "ākāśaḥ nīlaḥ asti.", "The sky is blue.", ""),
            ("samudra", "समुद्रः", "samudraḥ", "noun", "ocean", "m", "", "water", "The ocean; masculine noun.", "समुद्रः गभीरः अस्ति।", "samudraḥ gabhīraḥ asti.", "The ocean is deep.", ""),
            ("yana", "यानम्", "yānam", "noun", "vehicle", "n", "", "travel", "A vehicle; neuter noun from √या.", "यानम् मार्गे गच्छति।", "yānam mārge gacchati.", "The vehicle goes on the road.", "Related verb: याति (goes)."),
            ("calati", "चलति", "calati", "verb", "walks", "चल्", "cal", "walk", "Present of √चल्.", "पथिकः मार्गे चलति।", "pathikaḥ mārge calati.", "The traveler walks on the road.", ""),
            ("bhramati", "भ्रमति", "bhramati", "verb", "wanders", "भ्रम्", "bhram", "walk", "Present of √भ्रम्.", "मुनिः वने भ्रमति।", "muniḥ vane bhramati.", "The sage wanders in the forest.", ""),
            ("tarati", "तरति", "tarati", "verb", "crosses", "तॄ", "tṝ", "water", "Present of √तॄ, to cross over.", "नाविकः नदीं तरति।", "nāvikaḥ nadīṃ tarati.", "The boatman crosses the river.", ""),
            ("arohati", "आरोहति", "ārohati", "verb", "climbs", "रुह्", "ruh", "nature", "Present of आ + √रुह्.", "बालकः वृक्षम् आरोहति।", "bālakaḥ vṛkṣam ārohati.", "The boy climbs the tree.", ""),
            ("avatarati", "अवतरति", "avatarati", "verb", "descends", "तॄ", "tṝ", "nature", "Present of अव + √तॄ, to come down.", "कपिः वृक्षात् अवतरति।", "kapiḥ vṛkṣāt avatarati.", "The monkey comes down from the tree.", ""),
            ("pravishati", "प्रविशति", "praviśati", "verb", "enters", "विश्", "viś", "door", "Present of प्र + √विश्.", "अतिथिः गृहं प्रविशति।", "atithiḥ gṛhaṃ praviśati.", "The guest enters the house.", ""),
            ("nirgacchati", "निर्गच्छति", "nirgacchati", "verb", "exits", "गम्", "gam", "door", "Present of निर् + √गम्.", "सः गृहात् निर्गच्छति।", "saḥ gṛhāt nirgacchati.", "He leaves the house.", ""),
            ("nayati", "नयति", "nayati", "verb", "leads", "नी", "nī", "walk", "Present of √नी.", "गुरुः छात्रान् नयति।", "guruḥ chātrān nayati.", "The teacher leads the students.", ""),
            ("vahati", "वहति", "vahati", "verb", "carries", "वह्", "vah", "travel", "Present of √वह्, to carry or flow.", "अश्वः भारं वहति।", "aśvaḥ bhāraṃ vahati.", "The horse carries the load.", ""),
            ("varshati", "वर्षति", "varṣati", "verb", "rains", "वृष्", "vṛṣ", "water", "Present of √वृष्.", "मेघः वर्षति।", "meghaḥ varṣati.", "The cloud rains.", "Related noun: वर्षा (rain)."),
            ("tapati", "तपति", "tapati", "verb", "shines", "तप्", "tap", "nature", "Present of √तप्, to heat or shine.", "सूर्यः आकाशे तपति।", "sūryaḥ ākāśe tapati.", "The sun shines in the sky.", ""),
            ("vati", "वाति", "vāti", "verb", "blows", "वा", "vā", "nature", "Present of √वा, of wind.", "वायुः वाति।", "vāyuḥ vāti.", "The wind blows.", ""),
            ("patati", "पतति", "patati", "verb", "falls", "पत्", "pat", "nature", "Present of √पत्.", "पत्रं वृक्षात् पतति।", "patraṃ vṛkṣāt patati.", "The leaf falls from the tree.", ""),
        ],
    },
    {
        "level": 5,
        "theme": "dainika",
        "themeLabel": "Daily life",
        "themeSa": "दैनिकजीवनम्",
        "rows": [
            ("karya", "कार्यम्", "kāryam", "noun", "work", "n", "", "work", "Work or duty; neuter gerundive noun.", "कार्यम् महत्त्वपूर्णम् अस्ति।", "kāryam mahattvapūrṇam asti.", "The work is important.", "Related verb: करोति (does)."),
            ("samaya", "समयः", "samayaḥ", "noun", "time", "m", "", "work", "Time; masculine noun.", "समयः शीघ्रं गच्छति।", "samayaḥ śīghraṃ gacchati.", "Time goes quickly.", ""),
            ("dina", "दिनम्", "dinam", "noun", "day", "n", "", "nature", "A day; neuter noun.", "दिनम् उज्ज्वलम् अस्ति।", "dinam ujjvalam asti.", "The day is bright.", ""),
            ("ratri", "रात्रिः", "rātriḥ", "noun", "night", "f", "", "sleep", "Night; feminine i-stem noun.", "रात्रिः शान्ता अस्ति।", "rātriḥ śāntā asti.", "The night is peaceful.", ""),
            ("vastra", "वस्त्रम्", "vastram", "noun", "garment", "n", "", "person", "Cloth or clothing; neuter noun.", "वस्त्रम् शुभ्रम् अस्ति।", "vastram śubhram asti.", "The garment is white.", ""),
            ("dhana", "धनम्", "dhanam", "noun", "wealth", "n", "", "work", "Wealth; neuter noun.", "धनं न शाश्वतम्।", "dhanaṃ na śāśvatam.", "Wealth is not permanent.", ""),
            ("patra", "पत्रम्", "patram", "noun", "letter", "n", "", "write", "A leaf or letter; neuter noun.", "पत्रं मित्राय लिखामि।", "patraṃ mitrāya likhāmi.", "I write a letter to a friend.", ""),
            ("gita", "गीतम्", "gītam", "noun", "song", "n", "", "speak", "A song; neuter noun from √गै.", "गीतं मधुरम् अस्ति।", "gītaṃ madhuram asti.", "The song is sweet.", "Related verb: गायति (sings)."),
            ("katha", "कथा", "kathā", "noun", "story", "f", "", "book", "A story; feminine noun.", "कथा रोचका अस्ति।", "kathā rocakā asti.", "The story is interesting.", "Related verb: कथयति (tells)."),
            ("krida", "क्रीडा", "krīḍā", "noun", "game", "f", "", "play", "Play or a game; feminine noun.", "क्रीडा बालकेभ्यः रोचते।", "krīḍā bālakebhyaḥ rocate.", "The game pleases the children.", "Related verb: क्रीडति (plays)."),
            ("yatra", "यात्रा", "yātrā", "noun", "journey", "f", "", "travel", "A journey; feminine noun.", "यात्रा दीर्घा अस्ति।", "yātrā dīrghā asti.", "The journey is long.", ""),
            ("seva", "सेवा", "sevā", "noun", "service", "f", "", "work", "Service; feminine noun.", "सेवा धर्मः अस्ति।", "sevā dharmaḥ asti.", "Service is a duty.", "Related verb: सेवते (serves)."),
            ("shrama", "श्रमः", "śramaḥ", "noun", "effort", "m", "", "work", "Toil or effort; masculine noun.", "श्रमः फलं ददाति।", "śramaḥ phalaṃ dadāti.", "Effort yields fruit.", "Related verb: श्राम्यति (toils)."),
            ("karoti", "करोति", "karoti", "verb", "does", "कृ", "kṛ", "work", "Present of √कृ, a class 8 verb.", "छात्रः कार्यं करोति।", "chātraḥ kāryaṃ karoti.", "The student does the work.", "Related noun: कार्यम् (work)."),
            ("dadati", "ददाति", "dadāti", "verb", "gives", "दा", "dā", "work", "Present of √दा, a class 3 verb.", "राजा धनं ददाति।", "rājā dhanaṃ dadāti.", "The king gives wealth.", ""),
            ("grhnati", "गृह्णाति", "gṛhṇāti", "verb", "takes", "ग्रह्", "grah", "work", "Present of √ग्रह्, a class 9 verb.", "बालकः पुस्तकम् गृह्णाति।", "bālakaḥ pustakam gṛhṇāti.", "The boy takes the book.", ""),
            ("krinati", "क्रीणाति", "krīṇāti", "verb", "buys", "क्री", "krī", "work", "Present of √क्री.", "सा फलानि क्रीणाति।", "sā phalāni krīṇāti.", "She buys fruits.", ""),
            ("vikrinite", "विक्रीणीते", "vikrīṇīte", "verb", "sells", "क्री", "krī", "work", "Ātmanepada present of वि + √क्री.", "वणिक् वस्त्राणि विक्रीणीते।", "vaṇik vastrāṇi vikrīṇīte.", "The merchant sells garments.", ""),
            ("dharayati", "धारयति", "dhārayati", "verb", "wears", "धृ", "dhṛ", "person", "Causative present of √धृ, to wear or hold.", "सा शुभ्रं वस्त्रं धारयति।", "sā śubhraṃ vastraṃ dhārayati.", "She wears a white garment.", ""),
            ("racayati", "रचयति", "racayati", "verb", "composes", "रच्", "rac", "write", "Present of √रच्.", "कविः काव्यं रचयति।", "kaviḥ kāvyaṃ racayati.", "The poet composes a poem.", ""),
            ("sevate", "सेवते", "sevate", "verb", "serves", "सेव्", "sev", "work", "Ātmanepada present of √सेव्.", "शिष्यः गुरुं सेवते।", "śiṣyaḥ guruṃ sevate.", "The pupil serves the teacher.", "Related noun: सेवा (service)."),
            ("shramyati", "श्राम्यति", "śrāmyati", "verb", "toils", "श्रम्", "śram", "work", "Present of √श्रम्.", "कृषकः क्षेत्रे श्राम्यति।", "kṛṣakaḥ kṣetre śrāmyati.", "The farmer toils in the field.", "Related noun: श्रमः (effort)."),
            ("pratikshate", "प्रतीक्षते", "pratīkṣate", "verb", "waits", "ईक्ष्", "īkṣ", "time", "Ātmanepada present of प्रति + √ईक्ष्.", "सा मित्रं प्रतीक्षते।", "sā mitraṃ pratīkṣate.", "She waits for her friend.", ""),
            ("milati", "मिलति", "milati", "verb", "meets", "मिल्", "mil", "friend", "Present of √मिल्.", "मित्रे उद्याने मिलतः।", "mitre udyāne milataḥ.", "The two friends meet in the garden.", ""),
            ("tyajati", "त्यजति", "tyajati", "verb", "leaves", "त्यज्", "tyaj", "travel", "Present of √त्यज्.", "सः ग्रामं त्यजति।", "saḥ grāmaṃ tyajati.", "He leaves the village.", ""),
            ("rakshati", "रक्षति", "rakṣati", "verb", "protects", "रक्ष्", "rakṣ", "person", "Present of √रक्ष्.", "राजा प्रजाः रक्षति।", "rājā prajāḥ rakṣati.", "The king protects the people.", ""),
        ],
    },
    {
        "level": 6,
        "theme": "vyākaraṇa",
        "themeLabel": "Abstract & grammar",
        "themeSa": "व्याकरणम्",
        "rows": [
            ("satya", "सत्यम्", "satyam", "noun", "truth", "n", "", "grammar", "Truth; neuter noun.", "सत्यम् एव जयते।", "satyam eva jayate.", "Truth alone triumphs.", ""),
            ("dharma", "धर्मः", "dharmaḥ", "noun", "duty", "m", "", "grammar", "Duty, law, or righteousness; masculine noun.", "धर्मः रक्षति रक्षितः।", "dharmaḥ rakṣati rakṣitaḥ.", "Dharma protects the one who protects it.", ""),
            ("sukha", "सुखम्", "sukham", "noun", "happiness", "n", "", "thought", "Happiness; neuter noun.", "सुखं सर्वे इच्छन्ति।", "sukhaṃ sarve icchanti.", "Everyone desires happiness.", ""),
            ("duhkha", "दुःखम्", "duḥkham", "noun", "sorrow", "n", "", "thought", "Sorrow; neuter noun.", "दुःखं क्षणिकम् अस्ति।", "duḥkhaṃ kṣaṇikam asti.", "Sorrow is momentary.", ""),
            ("priti", "प्रीतिः", "prītiḥ", "noun", "affection", "f", "", "friend", "Affection; feminine noun.", "मित्रे प्रीतिः अस्ति।", "mitre prītiḥ asti.", "There is affection for a friend.", ""),
            ("shanti", "शान्तिः", "śāntiḥ", "noun", "peace", "f", "", "nature", "Peace; feminine noun.", "शान्तिः मनसि अस्ति।", "śāntiḥ manasi asti.", "Peace is in the mind.", ""),
            ("krodha", "क्रोधः", "krodhaḥ", "noun", "anger", "m", "", "thought", "Anger; masculine noun.", "क्रोधः विनाशाय भवति।", "krodhaḥ vināśāya bhavati.", "Anger leads to ruin.", "Related verb: क्रुध्यति (is angry)."),
            ("bhaya", "भयम्", "bhayam", "noun", "fear", "n", "", "thought", "Fear; neuter noun.", "भयम् त्यज।", "bhayam tyaja.", "Abandon fear.", "Related verb: बिभेति (fears)."),
            ("asha", "आशा", "āśā", "noun", "hope", "f", "", "thought", "Hope; feminine noun.", "आशा जीवने अस्ति।", "āśā jīvane asti.", "There is hope in life.", "Related verb: आशास्ते (hopes)."),
            ("vicara", "विचारः", "vicāraḥ", "noun", "thought", "m", "", "thought", "A thought or deliberation; masculine noun.", "विचारः गम्भीरः अस्ति।", "vicāraḥ gambhīraḥ asti.", "The thought is profound.", "Related verb: चिन्तयति (thinks)."),
            ("nirnaya", "निर्णयः", "nirṇayaḥ", "noun", "decision", "m", "", "grammar", "A decision; masculine noun.", "निर्णयः स्पष्टः अस्ति।", "nirṇayaḥ spaṣṭaḥ asti.", "The decision is clear.", ""),
            ("pragati", "प्रगतिः", "pragatiḥ", "noun", "progress", "f", "", "work", "Progress; feminine noun.", "छात्रस्य प्रगतिः उत्तमा।", "chātrasya pragatiḥ uttamā.", "The student's progress is excellent.", ""),
            ("samadhana", "समाधानम्", "samādhānam", "noun", "solution", "n", "", "question", "A solution; neuter noun.", "समस्यायाः समाधानम् अस्ति।", "samasyāyāḥ samādhānam asti.", "There is a solution to the problem.", ""),
            ("janati", "जानाति", "jānāti", "verb", "knows", "ज्ञा", "jñā", "thought", "Present of √ज्ञा, a class 9 verb.", "गुरुः सर्वं जानाति।", "guruḥ sarvaṃ jānāti.", "The teacher knows everything.", "Related noun: ज्ञानम् (knowledge)."),
            ("icchati", "इच्छति", "icchati", "verb", "wants", "इष्", "iṣ", "thought", "Present of √इष्.", "बालकः जलम् इच्छति।", "bālakaḥ jalam icchati.", "The boy wants water.", ""),
            ("shaknoti", "शक्नोति", "śaknoti", "verb", "is able", "शक्", "śak", "work", "Present of √शक्.", "सा पठितुं शक्नोति।", "sā paṭhituṃ śaknoti.", "She is able to read.", ""),
            ("manyate", "मन्यते", "manyate", "verb", "considers", "मन्", "man", "thought", "Ātmanepada present of √मन्.", "सः सत्यं मन्यते।", "saḥ satyaṃ manyate.", "He considers it true.", ""),
            ("vishvasiti", "विश्वसिति", "viśvasiti", "verb", "trusts", "श्वस्", "śvas", "friend", "Present of वि + √श्वस्.", "मित्रं मित्रे विश्वसिति।", "mitraṃ mitre viśvasiti.", "A friend trusts a friend.", ""),
            ("kshamate", "क्षमते", "kṣamate", "verb", "forgives", "क्षम्", "kṣam", "friend", "Ātmanepada present of √क्षम्.", "माता पुत्रं क्षमते।", "mātā putraṃ kṣamate.", "The mother forgives the son.", ""),
            ("prasidati", "प्रसीदति", "prasīdati", "verb", "is pleased", "सद्", "sad", "person", "Present of प्र + √सद्.", "गुरुः शिष्ये प्रसीदति।", "guruḥ śiṣye prasīdati.", "The teacher is pleased with the pupil.", ""),
            ("krudhyati", "क्रुध्यति", "krudhyati", "verb", "is angry", "क्रुध्", "krudh", "thought", "Present of √क्रुध्.", "सः अन्याये क्रुध्यति।", "saḥ anyāye krudhyati.", "He is angry at injustice.", "Related noun: क्रोधः (anger)."),
            ("bibheti", "बिभेति", "bibheti", "verb", "fears", "भी", "bhī", "thought", "Present of √भी, a class 3 verb.", "शिशुः अन्धकारात् बिभेति।", "śiśuḥ andhakārāt bibheti.", "The child fears the dark.", "Related noun: भयम् (fear)."),
            ("ashaste", "आशास्ते", "āśāste", "verb", "hopes", "शास्", "śās", "thought", "Ātmanepada present of आ + √शास्.", "छात्रः सफलताम् आशास्ते।", "chātraḥ saphalatām āśāste.", "The student hopes for success.", "Related noun: आशा (hope)."),
            ("sadhayati", "साधयति", "sādhayati", "verb", "accomplishes", "साध्", "sādh", "work", "Causative present of √साध्.", "वीरः कार्यं साधयति।", "vīraḥ kāryaṃ sādhayati.", "The hero accomplishes the task.", ""),
            ("vardhate", "वर्धते", "vardhate", "verb", "grows", "वृध्", "vṛdh", "nature", "Ātmanepada present of √वृध्.", "वृक्षः वर्षासु वर्धते।", "vṛkṣaḥ varṣāsu vardhate.", "The tree grows in the rains.", ""),
            ("sidhyati", "सिध्यति", "sidhyati", "verb", "succeeds", "सिध्", "sidh", "work", "Present of √सिध्.", "अभ्यासः सिध्यति।", "abhyāsaḥ sidhyati.", "Practice succeeds.", ""),
        ],
    },
]

GENDER = {"m": "masculine", "f": "feminine", "n": "neuter"}


def explanation_for(row: tuple) -> str:
    _id, word, iast, typ, english, extra, extra_iast, _icon, hint, *_rest = row
    if typ == "noun":
        gender = GENDER.get(extra, extra)
        return (
            f"{word} ({iast}) is a {gender} noun meaning “{english}”. "
            f"In Sanskrit, nouns (nāman / संज्ञा) name a person, place, thing, or idea and take case endings. {hint}"
        )
    return (
        f"{word} ({iast}) is a finite verb meaning “{english}”. "
        f"It is the present-tense third-person singular of √{extra} ({extra_iast}). "
        f"Verbs (ākhyāta / क्रिया) express action or state and change for person and number. {hint}"
    )


def grammar_note(row: tuple) -> str:
    _id, word, iast, typ, english, extra, extra_iast, _icon, hint, _sa, _iast, _en, note = row
    if typ == "noun":
        return (
            f"Look for a nominal stem plus a case ending. Here the citation form is the nominative singular. "
            f"Gender: {GENDER.get(extra, extra)}. {note or hint}"
        )
    return (
        f"Finite verbs often end in -ति or -ते in the present third-person singular. "
        f"Dictionary root: √{extra} / {extra_iast}. {note or hint}"
    )


def build() -> dict:
    words = []
    levels = []
    for level in LEVELS:
        ids = []
        nouns = verbs = 0
        for row in level["rows"]:
            (
                wid,
                word,
                iast,
                typ,
                english,
                extra,
                extra_iast,
                icon,
                hint,
                ex_sa,
                ex_iast,
                ex_en,
                note,
            ) = row
            if typ == "noun":
                nouns += 1
            else:
                verbs += 1
            entry = {
                "id": wid,
                "word": word,
                "iast": iast,
                "type": typ,
                "english": english,
                "level": level["level"],
                "theme": level["theme"],
                "themeLabel": level["themeLabel"],
                "hint": hint,
                "explanation": explanation_for(row),
                "grammarNote": grammar_note(row),
                "example": {"sanskrit": ex_sa, "iast": ex_iast, "english": ex_en},
                "image": f"/assets/icons/{icon}.svg",
                "ambiguous": bool(note),
            }
            if typ == "noun":
                entry["gender"] = extra
            else:
                entry["dhatu"] = extra
                entry["dhatuIast"] = extra_iast
            if note:
                entry["ambiguityNote"] = note
            words.append(entry)
            ids.append(wid)
        if nouns != verbs:
            raise SystemExit(f"Level {level['level']} is unbalanced: {nouns} nouns / {verbs} verbs")
        levels.append(
            {
                "level": level["level"],
                "theme": level["theme"],
                "themeLabel": level["themeLabel"],
                "themeSa": level["themeSa"],
                "wordIds": ids,
            }
        )
    return {
        "language": "sa",
        "title": "Śabdaviveka",
        "count": len(words),
        "levels": levels,
        "words": words,
    }


def main() -> None:
    data = build()
    out = Path(__file__).resolve().parents[1] / "data" / "words.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {data['count']} words to {out}")


if __name__ == "__main__":
    main()
