/* ==========================================================================
   TEACHER'S COMPASS · SITE CONTENT
   --------------------------------------------------------------------------
   This is the only file you need to edit to change what the site shows.
   - Replace every value that starts with "PASTE_" with your real link.
   - Add, remove or reorder items in any list. Keep the commas and quotes.
   - Items marked  sample: true  are examples. Delete them when you add yours.
   ========================================================================== */

window.SITE = {
  name: "Teacher's Compass",
  tagline: "Ready-to-use English materials for Moroccan middle and high school classrooms.",

  /* ---- Google Drive folders (open with "Anyone with the link can view") ---- */
  drives: {
    /* Teacher's Compass, own materials: High School Program and Middle School Program */
    teachers: "https://drive.google.com/drive/folders/1L1PISiZI_L4VPZb5p-4cxqniix5lE42v",
    teachersMiddle: "https://drive.google.com/drive/folders/1SvGNaAOhYfpSlsHN6-oC8sN6NE9WtIj4",
    /* The original Teacher's Compass: materials collected from various sources */
    teachersCollection: "https://drive.google.com/drive/folders/19OYqUuS2-VosT0AQ_9Zp4gv2abYoL3I9?usp=drive_link",
    applicants: "https://drive.google.com/drive/folders/10m_oL1VmLnIKvHHi5ZG9YiR9wxqqvr_p?usp=drive_link",
    crmef: "https://drive.google.com/drive/folders/11vmAxFzE78JsXa26gfUQPsY6ssY4PwOx?usp=drive_link",
    communication: "https://drive.google.com/drive/folders/17P7GYtpPoervoJa1Uq-65-ZkulQWuuHa?usp=drive_link",
    improvement: "https://drive.google.com/drive/folders/1wRv9etKMtXFpVosLYrprbPXjRkdj_Qv5",
    /* PPT Realm (high school): The People's PPT decks and lesson plans */
    ppt: "https://drive.google.com/drive/folders/1P8OOD4mfuZcZy1_hGFf1qTy8JzeeFR4y"
  },

  /* ---- Contact ----
     whatsapp: your number in international format, digits only,
     e.g. "212600000000" (212 = Morocco, without the first 0).
     instagram: your username without the @. */
  contact: {
    email: "badreddine.ousfouri19@gmail.com",
    whatsapp: "212617048548",
    instagram: "gha_badr"
  },

  /* ---- What's new ----
     Newest first. date: year-month-day. text: one short sentence. link (optional): where it opens, such as "#teachers".
     The first entry shows as one line on the home page; an entry is marked "New" for 14 days. Empty list = no line. */
  whatsNew: [
    { date: "2027-01-02", text: "Every textbook: each unit has its own page, with one box per lesson and everything in teaching order.", link: "#teachers" },
    { date: "2027-01-02", text: "Leave and absence: how long, with what pay and what to hand in, in English and Arabic.", link: "#leave" },
    { date: "2027-01-02", text: "Portfolio maker: a new design, Loom, woven like a Moroccan rug, with a colour for each of your classes.", link: "portfolio/index.html" },
    { date: "2027-01-01", text: "Record book maker: ten designs, your classes and timetable inside, ready to print in A4 or A3.", link: "record-book/index.html" },
    { date: "2027-01-01", text: "Portfolio maker improved: sharper PDFs, and every cover follows your subject and school year.", link: "portfolio/index.html" },
    { date: "2026-12-31", text: "2nd Bac national exam: 98 past papers with answer keys, and practice for every part.", link: "exam/index.html" },
    { date: "2026-12-31", text: "Portfolio maker: pick one of ten designs, fill it in, download the PDF or the PowerPoint.", link: "portfolio/index.html" },
    { date: "2026-12-31", text: "New Outlook quizzes 1 to 3: five kinds, three levels, three versions, with answer keys and remedial work.", link: "#teachers" },
    { date: "2026-12-31", text: "A livelier site: arrows between designs, My shelf for the files you save, and a new compass to play with.", link: "" },
    { date: "2026-12-31", text: "Annual plannings in eight designs for all 11 textbooks, as PDF and PowerPoint.", link: "#home" },
    { date: "2026-12-31", text: "A simpler home page: open your textbook and its units in one click.", link: "#home" },
    { date: "2026-12-31", text: "Oral exam lessons for applicants: 78 pages for high school and 55 for middle school.", link: "#applicants" }
  ],

  /* ---- Help with Microsoft Office ----
     A short note shown on the Teachers page and in the How-To guide "Make it your own", with WhatsApp and Instagram buttons
     taken from "contact" above. Empty title = no note. */
  officeHelp: {
    title: "No PowerPoint or Word?",
    text: "The files open for free in Google Slides and Google Docs. Still stuck? Write to me and I will help you."
  },

  /* ---- Donations ----
     rib: your 24-digit RIB, shown in the donate card with a Copy button. bank: the bank's name.
     holder: the account holder's name as the bank writes it (empty = not shown).
     iban + swift: for transfers from abroad, shown in small print (empty = not shown).
     link: optional address of an online payment page; when filled, the card also gets a button that opens it.
     With rib and link both empty there is no donate button anywhere on the site. */
  donate: {
    rib: "127270211116848329000097",
    bank: "Banque Populaire",
    holder: "OUSFOURI BADREDDINE",
    iban: "MA64 1272 7021 1116 8483 2900 0097",
    swift: "BCPOMAMC",
    link: "",
    button: "Support the site",
    title: "Did this save you an evening?",
    text: "Everything here is free and stays free. If a lesson plan or a worksheet made your week lighter, you can give a little back by bank transfer. Even 10 dirhams helps keep the library growing.",
    action: "Give online"
  },

  /* ---- Contact form ----
     Sent by FormSubmit (free, no account) to this email. The very first message
     sends an activation email from FormSubmit: click "Activate Form" in it once. */
  formsEmail: "badreddine.ousfouri19@gmail.com",
  /* Teacher uploads: the web app address of the Google script that saves them in a private
     Drive folder. While it is empty the form says that sharing opens soon and sends nothing. */
  forumScript: "https://script.google.com/macros/s/AKfycbyfiF0pdddUnhQ7SJ-UasS9PARN_QjZYJXJUBnRB3ZKX0l-FXymJyv8z49sHrooHHIT/exec",

  /* ---- Comments (htmlcommentbox.com) ----
     Anyone can comment. To delete one: sign in at htmlcommentbox.com with the
     same Google account, open the page on the site and click "Delete" under it. */
  comments: {
    hcbMod: "%241%24wq1rdBcg%24B3PcqCfKNRAy0iWbMGdup0",
    hcbOpts: "16798",
    hcbTs: "1793445056475",
    pageBase: "https://teacherscompass.netlify.app/"
  },

  /* ---- Simulation video (YouTube, Unlisted) ----
     Paste only the ID: for https://youtu.be/AbC123xyz the ID is AbC123xyz */
  video: {
    youtubeId: "G4942ykUB28",
    title: "Oral test simulation",
    note: "A simulation recorded on the fly to show you what to expect in front of the jury. It lacks many pedagogical cues and components, but it does the job on the day of the oral exam. Take it and improve on it. Two small changes to make on the day:",
    /* Drive folder with the oral test voice notes for applicants */
    voiceNotes: "https://drive.google.com/drive/folders/10kcbKddbfbsIxuof1O9aQ2Fw5wF-8y9W",
    tips: [
      "Keep your hands out of your pockets. It can read as confidence or as stress. Only do it, and only a little, if you are sure it looks confident.",
      "Bring a bit more energy than in the video."
    ]
  },

  /* School stages and their levels. The Teachers page has a switch for each stage. */
  stages: [
    { name: "High School", levels: ["Common Core", "1BAC", "2BAC"] },
    { name: "Middle School", levels: ["1AC", "2AC", "3AC"] }
  ],
  levels: ["1AC", "2AC", "3AC", "Common Core", "1BAC", "2BAC"],

  types: [
    "Lesson plan", "Master lesson plan", "Worksheet", "Master worksheet", "Remedial worksheet", "Warm-up", "Exit ticket",
    "Lesson PPT", "Review game", "Test & quiz", "Answer key", "Annual planning", "Textbook", "Flashcards", "Audio", "Video"
  ],

  /* Shortcut folders shown on the Teachers page for each stage */
  teacherFolders: [
    { label: "Tests & Quizzes", stage: "High School", link: "https://drive.google.com/drive/folders/1ZJa7vA_BLyWSOnW6jo4RJMZDPVNJ9PL2" },
    { label: "Administrative Papers & Documents", stage: "High School", link: "https://drive.google.com/drive/folders/1z3Zo_rrV1I2leGDwzyNOWGfzN6Y1IEDV" },
    { label: "Teacher's Extras", stage: "High School", link: "https://drive.google.com/drive/folders/1gI19GPp3jJtAxq1W-STUkQPs_i1Fj3tq" },
    { label: "National English Framework", stage: "Middle School", link: "https://drive.google.com/drive/folders/1F60WxVeSnZ9nxVFpH9VCCXdVIG0PEZaW" },
    { label: "Annual Plannings", stage: "Middle School", link: "https://drive.google.com/drive/folders/1wEeotBU-rKkgJsv_nmej3TfSg4m4F4K8" },
    { label: "Extras", stage: "Middle School", link: "https://drive.google.com/drive/folders/1LlOLL05PeZH8e-BEtO5vo-TE3UvY3rHi" }
  ],

  /* Textbooks.
     stage: "High School" or "Middle School". level: the year the book is used in.
     subtitle: an optional second name shown under the title.
     color: the colour of the book's tile on the site.
     folder: the book's folder in the Drive (opens with "All materials").
     studentsBook, teachersBook, workbook, audio, annualPlanning: Drive links to each
     version of the book, its official audio and its 2026-27 annual planning.
     Leave "" until you have them. */
  books: [
    { name: "Visa to the World", subtitle: "", stage: "High School", level: "Common Core", color: "#1F6F8B",
      folder: "https://drive.google.com/drive/folders/1zk43ttX5S_HPNdM5_qcBgRxLRGS7ddhf",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Outlook", subtitle: "", stage: "High School", level: "Common Core", color: "#7A4B9A",
      folder: "https://drive.google.com/drive/folders/1Q--ycnhUvpzI-ZPSbqtwly9NIWSF2jBU",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Al Massar", subtitle: "Window on the World", stage: "High School", level: "Common Core", color: "#2E7D5B",
      folder: "https://drive.google.com/drive/folders/1A3XiyIK9laCDc_0MU3iHSNQCNRbn7SVn",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Ticket to English 1", subtitle: "", stage: "High School", level: "1BAC", color: "#C2571A",
      folder: "https://drive.google.com/drive/folders/1Eqw6ENZH0zQ5yVSjfZE0zvCefAzbvs_J",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Gateway to English 1", subtitle: "", stage: "High School", level: "1BAC", color: "#2846A8",
      folder: "https://drive.google.com/drive/folders/1K_ySt2xVQ5jNzoucFcWmvgu7FwKFfpa3",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Ticket to English 2", subtitle: "", stage: "High School", level: "2BAC", color: "#A23B3B",
      folder: "https://drive.google.com/drive/folders/1HrbMubA1fHUhT4zQSYgd_HnOTrkBjxB2",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Gateway to English 2", subtitle: "", stage: "High School", level: "2BAC", color: "#3A5F0B",
      folder: "https://drive.google.com/drive/folders/1uTempzQsNtuPGDFUK0Xgfd3PPLaBuIcm",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Insight into English", subtitle: "", stage: "High School", level: "2BAC", color: "#8A6D1F",
      folder: "https://drive.google.com/drive/folders/1WJYUZ_EZrEhS6OubYlMpoG_saaEU0k-4",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Spotlight 1", subtitle: "", stage: "Middle School", level: "1AC", color: "#0F7C8C",
      folder: "https://drive.google.com/drive/folders/1hlH2bzmVLRjQW1oRXssKzpLpODU0hVBV",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Spotlight 2", subtitle: "", stage: "Middle School", level: "2AC", color: "#B5482E",
      folder: "https://drive.google.com/drive/folders/1NoRDomGPti7Eb9bf4YznSy3V3EcBpvYY",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" },
    { name: "Spotlight 3", subtitle: "", stage: "Middle School", level: "3AC", color: "#5B4BA8",
      folder: "https://drive.google.com/drive/folders/135DIMa4WrO-eD3ziMJKEjH7CKcf3oOG4",
      studentsBook: "", teachersBook: "", workbook: "", audio: "", annualPlanning: "" }
  ],

  /* ---- Teachers' library ----
     type must match one of "types" above, book one of "books", level one of "levels".
     For type "Audio": src is a direct link to an .mp3 (for example "assets/audio/u1-track2.mp3"),
     thumb is an optional image. Without a thumb, a coloured tile is drawn. */
  materials: [
    { title: "Unit 1 reading lesson: full plan with timings", type: "Lesson plan", book: "Ticket to English 1", level: "1BAC", unit: "Unit 1", link: "", sample: true },
    { title: "Gerunds and infinitives practice sheet", type: "Worksheet", book: "Gateway to English 2", level: "2BAC", unit: "Unit 3", link: "", sample: true },
    { title: "Three-question exit ticket: future forms", type: "Exit ticket", book: "Insight into English", level: "2BAC", unit: "Unit 2", link: "", sample: true },
    { title: "Picture prompt warm-ups (10 slides)", type: "Warm-up", book: "Visa to the World", level: "Common Core", unit: "Unit 4", link: "", sample: true },
    { title: "Vocabulary race: review game for a whole unit", type: "Review game", book: "Outlook", level: "1BAC", unit: "Unit 5", link: "", sample: true },
    { title: "Mid-term test with answer key and marking grid", type: "Test & quiz", book: "Ticket to English 2", level: "2BAC", unit: "Units 1 to 3", link: "", sample: true },
    { title: "Remedial pack: present perfect vs past simple", type: "Remedial work", book: "Al Massar", level: "Common Core", unit: "Unit 2", link: "", sample: true },
    { title: "Writing lesson: an informal email", type: "Lesson plan", book: "Gateway to English 1", level: "1BAC", unit: "Unit 6", link: "", sample: true },
    { title: "Getting to know you: first-week warm-ups", type: "Warm-up", book: "Spotlight 1", level: "1AC", unit: "Starter unit", link: "", sample: true },
    { title: "Daily routines picture worksheet", type: "Worksheet", book: "Spotlight 2", level: "2AC", unit: "Unit 2", link: "", sample: true },
    { title: "End-of-unit review game", type: "Review game", book: "Spotlight 3", level: "3AC", unit: "Unit 3", link: "", sample: true },
    { title: "Listening 1: A day at the souk", type: "Audio", book: "Ticket to English 1", level: "1BAC", unit: "Unit 1", src: "", thumb: "", sample: true },
    { title: "Listening 2: Interview with a volunteer", type: "Audio", book: "Gateway to English 2", level: "2BAC", unit: "Unit 4", src: "", thumb: "", sample: true },
    { title: "Listening 3: Talking about future plans", type: "Audio", book: "Insight into English", level: "2BAC", unit: "Unit 2", src: "", thumb: "", sample: true },
    { title: "Listening 4: A phone call to a hotel", type: "Audio", book: "Visa to the World", level: "Common Core", unit: "Unit 5", src: "", thumb: "", sample: true }
  ],

  /* ---- Oral exam lessons (Applicants page) ----
     id = the file in the Teaching Well Drive; it must also be in assets/js/applicants-data.js */
  oralGuides: [
    { id: "14jdMl28eZykXZWQXDt5VNdSWvKtp4Xh7", title: "Middle School", note: "Spotlight 1, 2 and 3" },
    { id: "1mb5VIpqCn2azoHmawnrzL36i37Pje8vO", title: "High School", note: "Common Core, 1st Bac and 2nd Bac" }
  ],

  /* ---- Teaching Applicants (from the "Teaching Well" Drive) ----
     Each item: title, category (one of categories), desc, link.
     Put the year in the title of an exam, e.g. "Written exam 2025", so it can be searched. */
  applicants: {
    categories: ["Exams", "Interview", "Voice notes", "Teaching approaches", "Model lessons", "Classroom management", "Official documents"],
    items: [
      { title: "Written exam 2025 with model answers", category: "Exams", desc: "The 2025 recruitment exam paper and a model answer for each part.", link: "", sample: true },
      { title: "Written exam 2024", category: "Exams", desc: "The 2024 recruitment exam paper.", link: "", sample: true },
      { title: "Oral interview questions", category: "Interview", desc: "Common questions, how to structure an answer, and practice prompts.", link: "", sample: true },
      { title: "Oral test day: advice in voice notes", category: "Voice notes", desc: "Short voice notes on what to expect and how to prepare on the day.", link: "", sample: true },
      { title: "Teaching approaches in brief", category: "Teaching approaches", desc: "CLT, task-based learning and the competency approach, one page each.", link: "", sample: true },
      { title: "Model lesson plans", category: "Model lessons", desc: "Annotated plans for reading, writing, grammar and vocabulary lessons.", link: "", sample: true },
      { title: "Classroom management basics", category: "Classroom management", desc: "Routines, instructions and checking understanding in large classes.", link: "", sample: true },
      { title: "Official guidelines", category: "Official documents", desc: "The guidelines and curriculum texts every candidate should know.", link: "", sample: true }
    ]
  },

  /* ---- CRMEF Trainees (from the "CRMEF" Drive) ---- */
  crmef: {
    categories: ["Exams", "Practicum", "Observation grids", "Lesson planning", "Portfolio", "Action research"],
    items: [
      { title: "CRMEF entrance exams 2011 to 2025", category: "Exams", desc: "Past entrance exam papers, one file per year.", link: "", sample: true },
      { title: "Practicum survival guide", category: "Practicum", desc: "What to prepare before, during and after each school visit.", link: "", sample: true },
      { title: "Observation grids", category: "Observation grids", desc: "Ready-to-print grids for observing your mentor and your peers.", link: "", sample: true },
      { title: "Lesson planning templates", category: "Lesson planning", desc: "Editable templates that follow the training centre's format.", link: "", sample: true },
      { title: "Professional portfolio", category: "Portfolio", desc: "Structure, sample entries and reflection prompts.", link: "", sample: true },
      { title: "Action research", category: "Action research", desc: "Choosing a topic, collecting data and writing up your project.", link: "", sample: true }
    ]
  },

  /* ---- English Communication ----
     General English for one-to-one lessons, private schools and language centres.
     category must match one of the categories. */
  communication: {
    categories: ["Speaking", "Conversation cards", "Role-plays", "Games", "Young learners", "Phonics", "Business English", "Placement tests", "Worksheets"],
    items: [
      { title: "Conversation starters by level", category: "Conversation cards", desc: "Printable question cards from A1 to C1 for one-to-one lessons.", link: "", sample: true },
      { title: "Everyday role-plays", category: "Role-plays", desc: "At the doctor, at the bank, job interviews and more, with useful phrases.", link: "", sample: true },
      { title: "Phonics set for young learners", category: "Phonics", desc: "Letter sounds, blending cards and simple decodable texts.", link: "", sample: true },
      { title: "Classroom games that need no preparation", category: "Games", desc: "Ten quick games for vocabulary and speaking practice.", link: "", sample: true },
      { title: "Business English: emails and meetings", category: "Business English", desc: "Model emails, meeting phrases and short practice tasks.", link: "", sample: true },
      { title: "Quick placement test with key", category: "Placement tests", desc: "A 30-minute test to find a new learner's level.", link: "", sample: true }
    ]
  },

  /* ---- English Improvement ----
     For anyone improving their own English: books, articles, grammar and vocabulary. */
  improvement: {
    categories: ["Graded readers", "Books to read", "Articles", "Grammar", "Vocabulary", "Pronunciation", "Listening and podcasts", "Writing"],
    items: [
      { title: "Graded readers, A2 to B2", category: "Graded readers", desc: "Short novels written for learners, sorted by level.", link: "", sample: true },
      { title: "Novels worth reading in English", category: "Books to read", desc: "A reading list of modern classics with a short note on each.", link: "", sample: true },
      { title: "Grammar reference and practice", category: "Grammar", desc: "Grammar books with clear explanations and answer keys.", link: "", sample: true },
      { title: "Vocabulary in use", category: "Vocabulary", desc: "Topic-based vocabulary books and word lists for self-study.", link: "", sample: true },
      { title: "Articles for teachers of English", category: "Articles", desc: "Short, practical reads on methodology and classroom practice.", link: "", sample: true },
      { title: "Podcasts for learners", category: "Listening and podcasts", desc: "Podcasts with transcripts, from beginner to advanced.", link: "", sample: true }
    ]
  },

  /* ---- Forum: approved posts ----
     Only what is written here appears on the site, and only after the owner said yes to it.
     { ref: "TC-0001", title: "", type: "Worksheet", level: "1BAC", from: "Anonymous", date: "2027-01-05",
       files: [{ label: "PDF", link: "https://drive.google.com/file/d/.../view" }] } */
  forumPosts: []
};
