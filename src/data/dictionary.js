/**
 * English → Khmer dictionary data.
 *
 * To add a word, append a row to RAW below:
 *   ["word", [pos, "ខ្មែរ", "English example.", "ឧទាហរណ៍ខ្មែរ។", "optional English gloss"], ...more senses]
 *
 * pos codes: n, v, adj, adv, pron, prep, conj, i (interjection), num, o (other)
 *
 * This file holds the hand-written core words. Thousands of extra words can be
 * imported from a CSV with `node tools/import-csv.js` (see README.md).
 */
(function () {
  'use strict';

  /** Part-of-speech codes used in the compact RAW table. */
  const CODE = {
    n: 'noun',
    v: 'verb',
    adj: 'adjective',
    adv: 'adverb',
    pron: 'pronoun',
    prep: 'preposition',
    conj: 'conjunction',
    i: 'interjection',
    num: 'numeral',
    o: 'other',
  };

  /** Display order + English / Khmer names of each part of speech. */
  const POS_ORDER = ['noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition', 'conjunction', 'interjection', 'numeral', 'other'];
  const POS_LABELS = {
    noun: { en: 'noun', km: 'នាម' },
    verb: { en: 'verb', km: 'កិរិយាសព្ទ' },
    adjective: { en: 'adjective', km: 'គុណនាម' },
    adverb: { en: 'adverb', km: 'កិរិយាវិសេសន៍' },
    pronoun: { en: 'pronoun', km: 'សព្វនាម' },
    preposition: { en: 'preposition', km: 'បុព្វបទ' },
    conjunction: { en: 'conjunction', km: 'ឈ្នាប់' },
    interjection: { en: 'interjection', km: 'ឧទានសព្ទ' },
    numeral: { en: 'numeral', km: 'លេខ' },
    other: { en: 'other', km: 'ផ្សេងៗ' },
  };

  const RAW = [
    // ───────── Greetings & polite expressions ─────────
    ["hello", ["i", "សួស្តី", "Hello! How are you today?", "សួស្តី! តើថ្ងៃនេះអ្នកសុខសប្បាយជាទេ?", "a greeting"]],
    ["goodbye", ["i", "លាហើយ", "Goodbye! See you tomorrow.", "លាហើយ! ជួបគ្នាថ្ងៃស្អែក។"]],
    ["welcome", ["i", "ស្វាគមន៍", "Welcome to Cambodia!", "ស្វាគមន៍មកកាន់ប្រទេសកម្ពុជា!"]],
    ["thank you", ["i", "អរគុណ", "Thank you very much.", "អរគុណច្រើនណាស់។"]],
    ["please", ["i", "សូម", "Please sit down.", "សូមអង្គុយចុះ។", "used to make a polite request"]],
    ["sorry",
      ["adj", "អាណិត; សោកស្តាយ", "I feel sorry for him.", "ខ្ញុំអាណិតគាត់។", "feeling sympathy or regret"],
      ["i", "សុំទោស", "Sorry, I am late.", "សុំទោស ខ្ញុំមកយឺត។", "used to apologise"]],
    ["yes", ["adv", "បាទ / ចាស", "Yes, I understand.", "បាទ ខ្ញុំយល់ហើយ។", "បាទ is said by men, ចាស by women"]],
    ["no",
      ["adv", "ទេ; មិនមែន", "No, I don't like coffee.", "ទេ ខ្ញុំមិនចូលចិត្តកាហ្វេទេ។"],
      ["adj", "គ្មាន", "There is no water.", "គ្មានទឹកទេ។", "not any"]],

    // ───────── Pronouns & question words ─────────
    ["I", ["pron", "ខ្ញុំ", "I am a student.", "ខ្ញុំជាសិស្ស។"]],
    ["you", ["pron", "អ្នក; លោក; នាង", "Where do you live?", "តើអ្នករស់នៅឯណា?"]],
    ["he", ["pron", "គាត់; វា", "He is my brother.", "គាត់ជាបងប្រុសរបស់ខ្ញុំ។"]],
    ["she", ["pron", "នាង; គាត់", "She is a nurse.", "នាងជាគិលានុបដ្ឋាយិកា។"]],
    ["it", ["pron", "វា", "It is very small.", "វាតូចណាស់។"]],
    ["we", ["pron", "យើង; ពួកយើង", "We live in Cambodia.", "យើងរស់នៅកម្ពុជា។"]],
    ["they", ["pron", "ពួកគេ", "They are playing football.", "ពួកគេកំពុងលេងបាល់ទាត់។"]],
    ["this", ["pron", "នេះ", "This is my book.", "នេះជាសៀវភៅរបស់ខ្ញុំ។"]],
    ["that", ["pron", "នោះ", "That is my house.", "នោះជាផ្ទះរបស់ខ្ញុំ។"]],
    ["who", ["pron", "នរណា; អ្នកណា", "Who is that man?", "បុរសនោះជានរណា?"]],
    ["what", ["pron", "អ្វី", "What is your name?", "តើអ្នកឈ្មោះអ្វី?"]],
    ["where", ["adv", "ឯណា; ទីណា", "Where are you from?", "តើអ្នកមកពីណា?"]],
    ["when", ["adv", "ពេលណា", "When do you start?", "តើអ្នកចាប់ផ្តើមពេលណា?"]],
    ["why", ["adv", "ហេតុអ្វី", "Why are you late?", "ហេតុអ្វីបានជាអ្នកមកយឺត?"]],
    ["how", ["adv", "យ៉ាងម៉េច; ដូចម្តេច", "How do you say this in English?", "តើពាក្យនេះនិយាយជាភាសាអង់គ្លេសយ៉ាងម៉េច?"]],

    // ───────── Core verbs ─────────
    ["be",
      ["v", "ជា", "She is a doctor.", "នាងជាវេជ្ជបណ្ឌិត។", "to be (identity)"],
      ["v", "នៅ", "He is at home.", "គាត់នៅផ្ទះ។", "to be (location)"]],
    ["have", ["v", "មាន", "I have two brothers.", "ខ្ញុំមានប្អូនប្រុសពីរនាក់។"]],
    ["do", ["v", "ធ្វើ", "What are you doing?", "តើអ្នកកំពុងធ្វើអ្វី?"]],
    ["make", ["v", "ធ្វើ; បង្កើត", "She makes cakes.", "នាងធ្វើនំ។"]],
    ["can", ["v", "អាច; ចេះ", "I can swim.", "ខ្ញុំចេះហែលទឹក។", "to be able to"]],
    ["go", ["v", "ទៅ", "I go to school by bicycle.", "ខ្ញុំទៅសាលារៀនដោយកង់។"]],
    ["come", ["v", "មក", "Please come here.", "សូមមកទីនេះ។"]],
    ["see", ["v", "ឃើញ; មើលឃើញ", "I can see the mountain.", "ខ្ញុំអាចមើលឃើញភ្នំ។"]],
    ["look", ["v", "មើល", "Look at the picture.", "សូមមើលរូបភាពនេះ។"]],
    ["know",
      ["v", "ដឹង", "I know the answer.", "ខ្ញុំដឹងចម្លើយ។", "to have information"],
      ["v", "ស្គាល់", "Do you know him?", "តើអ្នកស្គាល់គាត់ទេ?", "to be familiar with a person"]],
    ["want", ["v", "ចង់; ចង់បាន", "I want to learn English.", "ខ្ញុំចង់រៀនភាសាអង់គ្លេស។"]],
    ["need", ["v", "ត្រូវការ", "I need some water.", "ខ្ញុំត្រូវការទឹកបន្តិច។"]],
    ["love",
      ["v", "ស្រឡាញ់", "I love my family.", "ខ្ញុំស្រឡាញ់គ្រួសាររបស់ខ្ញុំ។"],
      ["n", "ក្តីស្រឡាញ់", "Love is more important than money.", "ក្តីស្រឡាញ់សំខាន់ជាងលុយ។"]],
    ["like",
      ["v", "ចូលចិត្ត", "She likes music.", "នាងចូលចិត្តតន្ត្រី។"],
      ["prep", "ដូច", "He runs like the wind.", "គាត់រត់លឿនដូចខ្យល់។"]],
    ["eat", ["v", "ញ៉ាំ; បរិភោគ", "Have you eaten yet?", "តើអ្នកញ៉ាំបាយហើយឬនៅ?"]],
    ["drink",
      ["v", "ផឹក", "I drink coffee in the morning.", "ខ្ញុំផឹកកាហ្វេពេលព្រឹក។"],
      ["n", "ភេសជ្ជៈ", "What drink would you like?", "តើអ្នកចង់បានភេសជ្ជៈអ្វី?"]],
    ["sleep", ["v", "ដេក; ដេកលក់", "I sleep at ten o'clock.", "ខ្ញុំចូលដេកនៅម៉ោងដប់។"]],
    ["walk",
      ["v", "ដើរ", "I walk to work.", "ខ្ញុំដើរទៅធ្វើការ។"],
      ["n", "ការដើរលេង", "Let's go for a walk.", "ចូរយើងទៅដើរលេង។"]],
    ["run", ["v", "រត់", "He runs every morning.", "គាត់រត់រាល់ព្រឹក។"]],
    ["sit", ["v", "អង្គុយ", "Please sit down.", "សូមអង្គុយចុះ។"]],
    ["stand", ["v", "ឈរ", "Please stand up.", "សូមក្រោកឈរឡើង។"]],
    ["open", ["v", "បើក", "Open the door, please.", "សូមបើកទ្វារ។"]],
    ["close", ["v", "បិទ", "Close the window.", "សូមបិទបង្អួច។"]],
    ["start", ["v", "ចាប់ផ្តើម", "The class starts at eight.", "ថ្នាក់រៀនចាប់ផ្តើមនៅម៉ោងប្រាំបី។"]],
    ["stop", ["v", "ឈប់", "The bus stops here.", "ឡានក្រុងឈប់នៅទីនេះ។"]],
    ["wait", ["v", "រង់ចាំ", "Please wait a moment.", "សូមរង់ចាំមួយភ្លែត។"]],
    ["think", ["v", "គិត", "I think so.", "ខ្ញុំគិតថាដូច្នេះ។"]],
    ["understand", ["v", "យល់", "I don't understand.", "ខ្ញុំមិនយល់ទេ។"]],
    ["remember", ["v", "ចងចាំ", "I remember her name.", "ខ្ញុំចងចាំឈ្មោះនាង។"]],
    ["forget", ["v", "ភ្លេច", "Don't forget your keys.", "កុំភ្លេចកូនសោរ។"]],
    ["live", ["v", "រស់នៅ", "I live in Phnom Penh.", "ខ្ញុំរស់នៅភ្នំពេញ។"]],
    ["play",
      ["v", "លេង", "The children play in the yard.", "កុមារលេងនៅក្នុងទីធ្លា។"],
      ["n", "ល្ខោន", "We watched a play last night.", "យើងបានមើលល្ខោនកាលពីយប់មិញ។", "a theatre performance"]],
    ["sing", ["v", "ច្រៀង", "She sings beautifully.", "នាងច្រៀងពីរោះ។"]],
    ["dance", ["v", "រាំ", "They dance at the festival.", "ពួកគេរាំនៅពិធីបុណ្យ។"]],
    ["cook", ["v", "ចម្អិនអាហារ; ធ្វើម្ហូប", "My mother cooks dinner.", "ម្តាយខ្ញុំចម្អិនអាហារពេលល្ងាច។"]],
    ["travel", ["v", "ធ្វើដំណើរ; ទៅលេង", "I love to travel.", "ខ្ញុំចូលចិត្តធ្វើដំណើរកម្សាន្ត។"]],
    ["ask", ["v", "សួរ", "May I ask a question?", "តើខ្ញុំអាចសួរសំណួរបានទេ?"]],
    ["answer",
      ["v", "ឆ្លើយ", "Please answer the question.", "សូមឆ្លើយសំណួរ។"],
      ["n", "ចម្លើយ", "Your answer is correct.", "ចម្លើយរបស់អ្នកត្រឹមត្រូវ។"]],
    ["say", ["v", "និយាយ; ពោល", "What did he say?", "គាត់បាននិយាយអ្វី?"]],
    ["give", ["v", "ឲ្យ", "Please give me a pen.", "សូមឲ្យប៊ិចមួយមកខ្ញុំ។"]],
    ["take", ["v", "យក", "Take this umbrella.", "សូមយកឆ័ត្រនេះទៅ។"]],
    ["buy", ["v", "ទិញ", "I want to buy a shirt.", "ខ្ញុំចង់ទិញអាវមួយ។"]],
    ["sell", ["v", "លក់", "They sell fresh fruit.", "ពួកគេលក់ផ្លែឈើស្រស់។"]],
    ["pay", ["v", "បង់ប្រាក់; បង់", "I paid by card.", "ខ្ញុំបានបង់ប្រាក់ដោយប័ណ្ណ។"]],
    ["send", ["v", "ផ្ញើ", "Please send me the file.", "សូមផ្ញើឯកសារមកខ្ញុំ។"]],
    ["find", ["v", "រក; រកឃើញ", "I can't find my keys.", "ខ្ញុំរកកូនសោរមិនឃើញទេ។"]],
    ["use", ["v", "ប្រើ; ប្រើប្រាស់", "May I use your phone?", "តើខ្ញុំអាចប្រើទូរស័ព្ទរបស់អ្នកបានទេ?"]],
    ["call", ["v", "ហៅ; ទូរស័ព្ទទៅ", "I will call you tonight.", "ខ្ញុំនឹងទូរស័ព្ទទៅអ្នកនៅយប់នេះ។"]],
    ["meet", ["v", "ជួប", "Nice to meet you.", "រីករាយដែលបានជួបអ្នក។"]],
    ["help",
      ["v", "ជួយ", "Can you help me?", "តើអ្នកអាចជួយខ្ញុំបានទេ?"],
      ["n", "ជំនួយ", "Thank you for your help.", "អរគុណសម្រាប់ជំនួយរបស់អ្នក។"]],
    ["work",
      ["v", "ធ្វើការ", "My father works at a bank.", "ឪពុកខ្ញុំធ្វើការនៅធនាគារ។"],
      ["n", "ការងារ", "I have a lot of work today.", "ថ្ងៃនេះខ្ញុំមានការងារច្រើន។"]],
    ["study",
      ["v", "សិក្សា; រៀន", "She studies English every evening.", "នាងរៀនភាសាអង់គ្លេសរាល់ល្ងាច។"],
      ["n", "ការសិក្សា", "This study is very useful.", "ការសិក្សានេះមានប្រយោជន៍ណាស់។"]],
    ["learn", ["v", "រៀន", "I learn new words every day.", "ខ្ញុំរៀនពាក្យថ្មីរាល់ថ្ងៃ។"]],
    ["teach", ["v", "បង្រៀន", "She teaches math.", "នាងបង្រៀនគណិតវិទ្យា។"]],
    ["read", ["v", "អាន", "I read the news every day.", "ខ្ញុំអានព័ត៌មានរាល់ថ្ងៃ។"]],
    ["write", ["v", "សរសេរ", "Write your name here.", "សូមសរសេរឈ្មោះរបស់អ្នកនៅទីនេះ។"]],
    ["speak", ["v", "និយាយ", "Do you speak English?", "តើអ្នកចេះនិយាយភាសាអង់គ្លេសទេ?"]],
    ["listen", ["v", "ស្តាប់", "Listen to the teacher.", "សូមស្តាប់លោកគ្រូ។"]],

    // ───────── People & family ─────────
    ["family", ["n", "គ្រួសារ", "I love my family.", "ខ្ញុំស្រឡាញ់គ្រួសាររបស់ខ្ញុំ។"]],
    ["mother", ["n", "ម្តាយ; ម៉ែ", "My mother is a teacher.", "ម្តាយរបស់ខ្ញុំជាគ្រូបង្រៀន។"]],
    ["father", ["n", "ឪពុក; ប៉ា", "My father drives a taxi.", "ឪពុករបស់ខ្ញុំបើកតាក់ស៊ី។"]],
    ["child", ["n", "កុមារ; កូន", "The child is sleeping.", "កុមារកំពុងដេក។"]],
    ["man", ["n", "បុរស; ប្រុស", "The man is tall.", "បុរសនោះខ្ពស់។"]],
    ["woman", ["n", "ស្ត្រី; នារី", "The woman is reading.", "ស្ត្រីនោះកំពុងអាន។"]],
    ["friend", ["n", "មិត្តភក្តិ", "He is my best friend.", "គាត់ជាមិត្តភក្តិដ៏ល្អបំផុតរបស់ខ្ញុំ។"]],
    ["teacher", ["n", "គ្រូ; គ្រូបង្រៀន", "My teacher is kind.", "គ្រូរបស់ខ្ញុំមានចិត្តល្អ។"]],
    ["student", ["n", "សិស្ស; និស្សិត", "Every student has a book.", "សិស្សម្នាក់ៗមានសៀវភៅមួយក្បាល។"]],
    ["doctor", ["n", "វេជ្ជបណ្ឌិត; គ្រូពេទ្យ", "The doctor is examining the patient.", "គ្រូពេទ្យកំពុងពិនិត្យអ្នកជំងឺ។"]],
    ["name", ["n", "ឈ្មោះ", "My name is Sok.", "ខ្ញុំឈ្មោះសុខ។"]],

    // ───────── Places & things ─────────
    ["house", ["n", "ផ្ទះ", "Our house is near the river.", "ផ្ទះរបស់យើងនៅជិតទន្លេ។"]],
    ["school", ["n", "សាលារៀន", "The children walk to school.", "កុមារដើរទៅសាលារៀន។"]],
    ["hospital", ["n", "មន្ទីរពេទ្យ", "He is in the hospital.", "គាត់នៅមន្ទីរពេទ្យ។"]],
    ["market", ["n", "ផ្សារ", "I buy vegetables at the market.", "ខ្ញុំទិញបន្លែនៅផ្សារ។"]],
    ["temple", ["n", "វត្ត", "We visited the temple.", "យើងបានទៅលេងវត្ត។", "a Buddhist temple"]],
    ["city", ["n", "ទីក្រុង", "Phnom Penh is a big city.", "ភ្នំពេញជាទីក្រុងធំ។"]],
    ["country", ["n", "ប្រទេស", "Cambodia is a beautiful country.", "កម្ពុជាជាប្រទេសស្រស់ស្អាត។"]],
    ["Cambodia", ["n", "កម្ពុជា", "Cambodia is in Southeast Asia.", "កម្ពុជាស្ថិតនៅអាស៊ីអាគ្នេយ៍។"]],
    ["Khmer", ["n", "ខ្មែរ", "She speaks Khmer and English.", "នាងនិយាយភាសាខ្មែរ និងភាសាអង់គ្លេស។"]],
    ["Phnom Penh", ["n", "ភ្នំពេញ", "Phnom Penh is the capital of Cambodia.", "ភ្នំពេញជារាជធានីនៃកម្ពុជា។"]],
    ["road", ["n", "ផ្លូវ", "The road is busy.", "ផ្លូវនេះមានចរាចរណ៍ច្រើន។"]],
    ["car", ["n", "ឡាន; រថយន្ត", "He drives a red car.", "គាត់បើកឡានពណ៌ក្រហម។"]],
    ["bicycle", ["n", "កង់", "I ride a bicycle to school.", "ខ្ញុំជិះកង់ទៅសាលារៀន។"]],
    ["book",
      ["n", "សៀវភៅ", "I read a book every week.", "ខ្ញុំអានសៀវភៅរាល់សប្តាហ៍។"],
      ["v", "កក់", "I booked a table for two.", "ខ្ញុំបានកក់តុសម្រាប់មនុស្សពីរនាក់។", "to reserve"]],
    ["phone", ["n", "ទូរស័ព្ទ", "My phone is new.", "ទូរស័ព្ទរបស់ខ្ញុំថ្មី។"]],
    ["computer", ["n", "កុំព្យូទ័រ", "I work on a computer.", "ខ្ញុំធ្វើការលើកុំព្យូទ័រ។"]],
    ["internet", ["n", "អ៊ីនធឺណិត", "The internet is fast here.", "អ៊ីនធឺណិតនៅទីនេះលឿន។"]],
    ["money", ["n", "លុយ; ប្រាក់", "I don't have much money.", "ខ្ញុំមិនមានលុយច្រើនទេ។"]],
    ["price", ["n", "តម្លៃ", "What is the price?", "តើតម្លៃប៉ុន្មាន?"]],
    ["medicine", ["n", "ថ្នាំ", "Take this medicine twice a day.", "សូមលេបថ្នាំនេះពីរដងក្នុងមួយថ្ងៃ។"]],
    ["music", ["n", "តន្ត្រី", "I listen to music every night.", "ខ្ញុំស្តាប់តន្ត្រីរាល់យប់។"]],
    ["story", ["n", "រឿង", "Tell me a story.", "សូមនិទានរឿងឲ្យខ្ញុំស្តាប់។"]],
    ["language", ["n", "ភាសា", "She speaks three languages.", "នាងនិយាយបីភាសា។"]],
    ["word", ["n", "ពាក្យ", "What does this word mean?", "តើពាក្យនេះមានន័យថាអ្វី?"]],
    ["question", ["n", "សំណួរ", "I have a question.", "ខ្ញុំមានសំណួរមួយ។"]],

    // ───────── Food & drink ─────────
    ["water",
      ["n", "ទឹក", "Please give me a glass of water.", "សូមឲ្យទឹកមួយកែវមកខ្ញុំ។"],
      ["v", "ស្រោចទឹក", "He waters the flowers every morning.", "គាត់ស្រោចទឹកផ្កាជារៀងរាល់ព្រឹក។"]],
    ["food", ["n", "ម្ហូបអាហារ", "The food here is delicious.", "ម្ហូបអាហារនៅទីនេះឆ្ងាញ់ណាស់។"]],
    ["rice", ["n", "បាយ; អង្ករ", "We eat rice every day.", "យើងញ៉ាំបាយរាល់ថ្ងៃ។", "បាយ is cooked rice, អង្ករ is uncooked rice"]],
    ["banana", ["n", "ចេក", "I eat a banana every day.", "ខ្ញុំញ៉ាំចេកមួយរាល់ថ្ងៃ។"]],
    ["mango", ["n", "ស្វាយ", "Ripe mango is sweet.", "ស្វាយទុំផ្អែម។"]],
    ["coconut", ["n", "ដូង", "Coconut water is refreshing.", "ទឹកដូងផឹកស្រស់ស្រាយណាស់។"]],
    ["apple", ["n", "ផ្លែប៉ោម", "She eats an apple.", "នាងញ៉ាំផ្លែប៉ោមមួយ។"]],
    ["durian", ["n", "ទុរេន", "Durian has a strong smell.", "ទុរេនមានក្លិនខ្លាំង។"]],
    ["orange",
      ["n", "ក្រូច", "I drink orange juice every morning.", "ខ្ញុំផឹកទឹកក្រូចរាល់ព្រឹក។", "the fruit"],
      ["adj", "ពណ៌ទឹកក្រូច", "She wore an orange scarf.", "នាងពាក់កន្សែងពណ៌ទឹកក្រូច។", "the colour"]],

    // ───────── Animals ─────────
    ["dog", ["n", "ឆ្កែ", "The dog is barking.", "ឆ្កែកំពុងព្រុស។"]],
    ["cat", ["n", "ឆ្មា", "The cat sleeps on the sofa.", "ឆ្មាដេកលើសាឡុង។"]],
    ["bird", ["n", "បក្សី; សត្វស្លាប", "A bird is singing.", "បក្សីមួយកំពុងច្រៀង។"]],
    ["fish", ["n", "ត្រី", "We eat fish with rice.", "យើងញ៉ាំត្រីជាមួយបាយ។"]],
    ["elephant", ["n", "ដំរី", "The elephant is very big.", "ដំរីធំណាស់។"]],
    ["chicken", ["n", "មាន់", "Chicken soup is delicious.", "ស៊ុបមាន់ឆ្ងាញ់។"]],
    ["cow", ["n", "គោ", "The cow eats grass.", "គោស៊ីស្មៅ។"]],
    ["pig", ["n", "ជ្រូក", "The farmer has three pigs.", "កសិករមានជ្រូកបីក្បាល។"]],

    // ───────── Body & health ─────────
    ["head", ["n", "ក្បាល", "My head hurts.", "ខ្ញុំឈឺក្បាល។"]],
    ["eye", ["n", "ភ្នែក", "She has brown eyes.", "នាងមានភ្នែកពណ៌ត្នោត។"]],
    ["hand", ["n", "ដៃ", "Wash your hands.", "សូមលាងដៃ។"]],
    ["foot", ["n", "ជើង", "My foot hurts.", "ខ្ញុំឈឺជើង។"]],
    ["mouth", ["n", "មាត់", "Open your mouth.", "សូមបើកមាត់។"]],
    ["heart", ["n", "បេះដូង; ដួងចិត្ត", "The heart pumps blood.", "បេះដូងបូមឈាម។"]],
    ["health", ["n", "សុខភាព", "Health is more important than money.", "សុខភាពសំខាន់ជាងលុយ។"]],

    // ───────── Nature & time ─────────
    ["sun", ["n", "ព្រះអាទិត្យ; ថ្ងៃ", "The sun rises in the east.", "ព្រះអាទិត្យរះនៅទិសខាងកើត។"]],
    ["moon", ["n", "ព្រះចន្ទ; ខែ", "The moon is bright tonight.", "ព្រះចន្ទភ្លឺនៅយប់នេះ។"]],
    ["sky", ["n", "មេឃ; ផ្ទៃមេឃ", "The sky is clear.", "មេឃច្បាស់ល្អ។"]],
    ["sea", ["n", "សមុទ្រ", "We swam in the sea.", "យើងបានហែលទឹកក្នុងសមុទ្រ។"]],
    ["river", ["n", "ទន្លេ; ស្ទឹង", "The Mekong is a long river.", "ទន្លេមេគង្គជាទន្លេដ៏វែង។", "ទន្លេ is a large river, ស្ទឹង a small one"]],
    ["mountain", ["n", "ភ្នំ", "We climbed the mountain.", "យើងបានឡើងភ្នំ។"]],
    ["tree", ["n", "ដើមឈើ", "There is a big tree in front of the house.", "មានដើមឈើធំមួយនៅមុខផ្ទះ។"]],
    ["flower", ["n", "ផ្កា", "These flowers smell sweet.", "ផ្កាទាំងនេះមានក្លិនក្រអូប។"]],
    ["rain",
      ["n", "ភ្លៀង", "The rain is heavy.", "ភ្លៀងធ្លាក់ខ្លាំង។"],
      ["v", "ភ្លៀង; ភ្លៀងធ្លាក់", "It rains a lot in July.", "ភ្លៀងធ្លាក់ច្រើននៅខែកក្កដា។"]],
    ["day", ["n", "ថ្ងៃ", "Today is a sunny day.", "ថ្ងៃនេះជាថ្ងៃដែលមានពន្លឺព្រះអាទិត្យ។"]],
    ["night", ["n", "យប់", "The stars shine at night.", "ផ្កាយភ្លឺនៅពេលយប់។"]],
    ["morning", ["n", "ព្រឹក", "I exercise every morning.", "ខ្ញុំហាត់ប្រាណរាល់ព្រឹក។"]],
    ["evening", ["n", "ល្ងាច", "We eat dinner in the evening.", "យើងញ៉ាំបាយនៅពេលល្ងាច។"]],
    ["week", ["n", "សប្តាហ៍", "I work five days a week.", "ខ្ញុំធ្វើការប្រាំថ្ងៃក្នុងមួយសប្តាហ៍។"]],
    ["month", ["n", "ខែ", "There are twelve months in a year.", "មួយឆ្នាំមានដប់ពីរខែ។"]],
    ["year", ["n", "ឆ្នាំ", "Happy New Year!", "ឆ្នាំថ្មីរីករាយ!"]],
    ["time",
      ["n", "ពេលវេលា; ពេល", "I don't have time.", "ខ្ញុំគ្មានពេលទេ។"],
      ["n", "ម៉ោង", "What time is it?", "ម៉ោងប៉ុន្មានហើយ?", "clock time"]],
    ["life", ["n", "ជីវិត", "Life is beautiful.", "ជីវិតគឺស្រស់ស្អាត។"]],
    ["peace", ["n", "សន្តិភាព", "We want peace.", "យើងចង់បានសន្តិភាព។"]],
    ["freedom", ["n", "សេរីភាព", "Freedom is important.", "សេរីភាពមានសារៈសំខាន់។"]],
    ["knowledge", ["n", "ចំណេះដឹង", "Knowledge is power.", "ចំណេះដឹងគឺជាអំណាច។"]],
    ["education", ["n", "ការអប់រំ", "Education changes lives.", "ការអប់រំផ្លាស់ប្តូរជីវិត។"]],

    // ───────── Adjectives ─────────
    ["good", ["adj", "ល្អ", "This is a good book.", "នេះជាសៀវភៅដ៏ល្អ។"]],
    ["bad", ["adj", "អាក្រក់; មិនល្អ", "The weather is bad today.", "អាកាសធាតុថ្ងៃនេះអាក្រក់។"]],
    ["big", ["adj", "ធំ", "They live in a big house.", "ពួកគេរស់នៅក្នុងផ្ទះធំ។"]],
    ["small", ["adj", "តូច", "I have a small dog.", "ខ្ញុំមានឆ្កែតូចមួយ។"]],
    ["long", ["adj", "វែង", "The river is long.", "ទន្លេនេះវែង។"]],
    ["short", ["adj", "ខ្លី", "The film is short.", "ភាពយន្តនេះខ្លី។"]],
    ["tall", ["adj", "ខ្ពស់", "He is very tall.", "គាត់ខ្ពស់ណាស់។"]],
    ["young", ["adj", "ក្មេង", "She is a young teacher.", "នាងជាគ្រូក្មេង។"]],
    ["old", ["adj", "ចាស់", "My grandfather is old.", "ជីតារបស់ខ្ញុំចាស់ហើយ។"]],
    ["new", ["adj", "ថ្មី", "I bought a new phone.", "ខ្ញុំបានទិញទូរស័ព្ទថ្មីមួយ។"]],
    ["beautiful", ["adj", "ស្អាត; ស្រស់ស្អាត", "The temple is beautiful.", "ប្រាសាទនេះស្អាតណាស់។"]],
    ["happy", ["adj", "សប្បាយចិត្ត; រីករាយ", "I am happy to see you.", "ខ្ញុំសប្បាយចិត្តដែលបានជួបអ្នក។"]],
    ["sad", ["adj", "ក្រៀមក្រំ; សោកសៅ", "She felt sad.", "នាងមានអារម្មណ៍ក្រៀមក្រំ។"]],
    ["tired", ["adj", "នឿយហត់", "I am tired after work.", "ខ្ញុំនឿយហត់ក្រោយពីធ្វើការ។"]],
    ["sick", ["adj", "ឈឺ", "He is sick today.", "ថ្ងៃនេះគាត់ឈឺ។"]],
    ["hot", ["adj", "ក្តៅ", "It is very hot today.", "ថ្ងៃនេះក្តៅណាស់។"]],
    ["cold",
      ["adj", "ត្រជាក់", "The water is cold.", "ទឹកត្រជាក់។"],
      ["n", "ជំងឺផ្តាសាយ", "I have a cold.", "ខ្ញុំកើតផ្តាសាយ។", "an illness"]],
    ["fast",
      ["adj", "លឿន", "He is a fast runner.", "គាត់ជាអ្នករត់លឿន។"],
      ["adv", "លឿន", "She speaks very fast.", "នាងនិយាយលឿនណាស់។"]],
    ["slow", ["adj", "យឺត", "The internet is slow today.", "ថ្ងៃនេះអ៊ីនធឺណិតយឺត។"]],
    ["easy", ["adj", "ងាយស្រួល", "The test was easy.", "ការប្រឡងនេះងាយស្រួល។"]],
    ["difficult", ["adj", "ពិបាក", "This question is difficult.", "សំណួរនេះពិបាក។"]],
    ["hard",
      ["adj", "រឹង", "The ground is hard.", "ដីនេះរឹង។", "not soft"],
      ["adj", "ពិបាក", "The exam was hard.", "ការប្រឡងនេះពិបាក។", "difficult"],
      ["adv", "អស់ពីសមត្ថភាព", "He studies hard.", "គាត់ខំរៀនអស់ពីសមត្ថភាព។"]],
    ["important", ["adj", "សំខាន់", "Health is very important.", "សុខភាពសំខាន់ណាស់។"]],
    ["delicious", ["adj", "ឆ្ងាញ់", "This soup is delicious.", "ស៊ុបនេះឆ្ងាញ់ណាស់។"]],
    ["expensive", ["adj", "ថ្លៃ", "This bag is too expensive.", "កាបូបនេះថ្លៃពេក។"]],
    ["cheap", ["adj", "ថោក", "Vegetables are cheap here.", "បន្លែនៅទីនេះថោក។"]],
    ["clean",
      ["adj", "ស្អាត", "The room is clean.", "បន្ទប់នេះស្អាត។"],
      ["v", "សម្អាត", "Please clean the room.", "សូមសម្អាតបន្ទប់។"]],
    ["dirty", ["adj", "កខ្វក់", "My hands are dirty.", "ដៃរបស់ខ្ញុំកខ្វក់។"]],
    ["far", ["adj", "ឆ្ងាយ", "The airport is far from here.", "អាកាសយានដ្ឋានស្ថិតនៅឆ្ងាយពីទីនេះ។"]],
    ["near", ["adj", "ជិត", "My house is near the school.", "ផ្ទះខ្ញុំនៅជិតសាលារៀន។"]],
    ["light",
      ["n", "ពន្លឺ; ភ្លើង", "Please turn on the light.", "សូមបើកភ្លើង។"],
      ["adj", "ស្រាល", "This bag is very light.", "កាបូបនេះស្រាលណាស់។", "not heavy"]],
    ["right",
      ["adj", "ត្រូវ; ត្រឹមត្រូវ", "You are right.", "អ្នកនិយាយត្រូវហើយ។", "correct"],
      ["n", "សិទ្ធិ", "Everyone has the right to education.", "មនុស្សគ្រប់រូបមានសិទ្ធិទទួលបានការអប់រំ។", "a legal or moral entitlement"],
      ["adv", "ស្តាំ", "Turn right at the corner.", "សូមបត់ស្តាំត្រង់ជ្រុងផ្លូវ។", "direction"]],
    ["red", ["adj", "ក្រហម", "She wears a red dress.", "នាងស្លៀករ៉ូបពណ៌ក្រហម។"]],
    ["blue", ["adj", "ខៀវ", "The sky is blue.", "មេឃពណ៌ខៀវ។"]],
    ["green", ["adj", "បៃតង", "The grass is green.", "ស្មៅពណ៌បៃតង។"]],
    ["yellow", ["adj", "លឿង", "Bananas are yellow.", "ចេកមានពណ៌លឿង។"]],
    ["white", ["adj", "ស", "I have a white shirt.", "ខ្ញុំមានអាវពណ៌ស។"]],
    ["black", ["adj", "ខ្មៅ", "The cat is black.", "ឆ្មាពណ៌ខ្មៅ។"]],

    // ───────── Adverbs ─────────
    ["very", ["adv", "ណាស់; ខ្លាំង", "It is very cold.", "ត្រជាក់ណាស់។", "ណាស់ is placed after the adjective"]],
    ["now", ["adv", "ឥឡូវនេះ", "Come now.", "សូមមកឥឡូវនេះ។"]],
    ["today", ["adv", "ថ្ងៃនេះ", "Today is Monday.", "ថ្ងៃនេះជាថ្ងៃច័ន្ទ។"]],
    ["tomorrow", ["adv", "ថ្ងៃស្អែក", "See you tomorrow.", "ជួបគ្នាថ្ងៃស្អែក។"]],
    ["yesterday", ["adv", "ម្សិលមិញ", "I met him yesterday.", "ខ្ញុំបានជួបគាត់កាលពីម្សិលមិញ។"]],
    ["always", ["adv", "ជានិច្ច", "He is always on time.", "គាត់មកទាន់ពេលជានិច្ច។"]],
    ["never", ["adv", "មិនដែល", "I have never seen snow.", "ខ្ញុំមិនដែលឃើញព្រិលទេ។"]],
    ["often", ["adv", "ញឹកញាប់", "We often eat out.", "យើងញ៉ាំនៅក្រៅផ្ទះញឹកញាប់។"]],
    ["here", ["adv", "ទីនេះ", "Come here.", "សូមមកទីនេះ។"]],
    ["there", ["adv", "ទីនោះ", "The shop is over there.", "ហាងនោះនៅទីនោះ។"]],
    ["also", ["adv", "ក៏ ... ដែរ", "She also speaks French.", "នាងក៏និយាយភាសាបារាំងដែរ។"]],
    ["again", ["adv", "ម្តងទៀត", "Please say it again.", "សូមនិយាយម្តងទៀត។"]],
    ["together", ["adv", "ជាមួយគ្នា", "Let's study together.", "ចូរយើងរៀនជាមួយគ្នា។"]],
    ["slowly", ["adv", "យឺតៗ", "Please speak slowly.", "សូមនិយាយយឺតៗ។"]],
    ["quickly", ["adv", "យ៉ាងរហ័ស", "He answered quickly.", "គាត់ឆ្លើយយ៉ាងរហ័ស។"]],

    // ───────── Prepositions & conjunctions ─────────
    ["in", ["prep", "ក្នុង", "The book is in the bag.", "សៀវភៅនៅក្នុងកាបូប។"]],
    ["on", ["prep", "លើ", "The cup is on the table.", "កែវនៅលើតុ។"]],
    ["at", ["prep", "នៅ", "I am at home.", "ខ្ញុំនៅផ្ទះ។"]],
    ["with", ["prep", "ជាមួយ", "I go with my friend.", "ខ្ញុំទៅជាមួយមិត្តភក្តិ។"]],
    ["from", ["prep", "ពី", "I come from Cambodia.", "ខ្ញុំមកពីប្រទេសកម្ពុជា។"]],
    ["to", ["prep", "ទៅ; ដល់", "I go to the market.", "ខ្ញុំទៅផ្សារ។"]],
    ["for", ["prep", "សម្រាប់", "This gift is for you.", "អំណោយនេះសម្រាប់អ្នក។"]],
    ["under", ["prep", "ក្រោម", "The cat is under the table.", "ឆ្មានៅក្រោមតុ។"]],
    ["between", ["prep", "រវាង; ចន្លោះ", "Sit between us.", "សូមអង្គុយនៅចន្លោះយើង។"]],
    ["before", ["prep", "មុន", "Wash your hands before eating.", "សូមលាងដៃមុនពេលញ៉ាំ។"]],
    ["after", ["prep", "ក្រោយ", "Call me after dinner.", "សូមទូរស័ព្ទមកខ្ញុំក្រោយពេលញ៉ាំបាយល្ងាច។"]],
    ["without", ["prep", "ដោយគ្មាន", "I can't live without water.", "ខ្ញុំមិនអាចរស់នៅដោយគ្មានទឹកបានទេ។"]],
    ["and", ["conj", "និង", "I like tea and coffee.", "ខ្ញុំចូលចិត្តតែនិងកាហ្វេ។"]],
    ["but", ["conj", "ប៉ុន្តែ", "I am tired, but happy.", "ខ្ញុំនឿយហត់ ប៉ុន្តែសប្បាយចិត្ត។"]],
    ["or", ["conj", "ឬ", "Tea or coffee?", "តែ ឬកាហ្វេ?"]],
    ["because", ["conj", "ពីព្រោះ", "I stayed home because it rained.", "ខ្ញុំនៅផ្ទះ ពីព្រោះភ្លៀងធ្លាក់។"]],
    ["if", ["conj", "ប្រសិនបើ", "If it rains, we will stay home.", "ប្រសិនបើភ្លៀង យើងនឹងនៅផ្ទះ។"]],

    // ───────── Numbers ─────────
    ["one", ["num", "មួយ", "I need one more minute.", "ខ្ញុំត្រូវការពេលមួយនាទីទៀត។"]],
    ["two", ["num", "ពីរ", "I have two cats.", "ខ្ញុំមានឆ្មាពីរក្បាល។"]],
    ["three", ["num", "បី", "Three students are absent.", "សិស្សបីនាក់អវត្តមាន។"]],
    ["four", ["num", "បួន", "There are four chairs.", "មានកៅអីបួន។"]],
    ["five", ["num", "ប្រាំ", "She is five years old.", "នាងអាយុប្រាំឆ្នាំ។"]],
    ["six", ["num", "ប្រាំមួយ", "It is six o'clock.", "ម៉ោងប្រាំមួយ។"]],
    ["seven", ["num", "ប្រាំពីរ", "A week has seven days.", "មួយសប្តាហ៍មានប្រាំពីរថ្ងៃ។"]],
    ["eight", ["num", "ប្រាំបី", "I wake up at eight.", "ខ្ញុំក្រោកនៅម៉ោងប្រាំបី។"]],
    ["nine", ["num", "ប្រាំបួន", "The shop opens at nine.", "ហាងបើកនៅម៉ោងប្រាំបួន។"]],
    ["ten", ["num", "ដប់", "I have ten books.", "ខ្ញុំមានសៀវភៅដប់ក្បាល។"]],
  ];

  /**
   * Converts a compact row into an Entry. Imported rows may omit the example
   * (en = '') – the example is then `null`.
   * @returns {import('../types/dictionary').Entry}
   */
  function toEntry([word, ...senses]) {
    return {
      word,
      senses: senses.map(([pos, km, en, kmExample, gloss]) => {
        if (!CODE[pos]) throw new Error(`Unknown part-of-speech code "${pos}" in entry "${word}"`);
        return {
          pos: CODE[pos],
          km,
          gloss: gloss || '',
          example: en ? { en, km: kmExample || '' } : null,
        };
      }),
    };
  }

  /** @type {import('../types/dictionary').Entry[]} */
  const ENTRIES = RAW.map(toEntry).sort((a, b) => a.word.localeCompare(b.word, 'en', { sensitivity: 'base' }));

  // Developer guard: warn about duplicate headwords.
  const seen = new Set();
  for (const { word } of ENTRIES) {
    const key = word.toLowerCase();
    if (seen.has(key)) console.warn(`Duplicate dictionary entry: "${word}"`);
    seen.add(key);
  }

  /**
   * Large imported datasets are split into shard files (src/data/shards/<key>.js)
   * that call registerShard() when loaded – see tools/import-csv.js.
   * `shardManifest` is (re)written by the importer.
   */
  const shardRows = {};
  function registerShard(key, rows) {
    shardRows[key] = rows;
  }

  window.KD = window.KD || {};
  window.KD.data = {
    ENTRIES,
    POS_ORDER,
    POS_LABELS,
    toEntry,
    shardRows,
    registerShard,
    shardManifest: { keys: [], counts: {}, total: 0, attribution: '' },
  };
})();
