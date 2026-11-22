/**
 * SRIKEYS ACADEMY — JOURNAL CONTENT MODEL
 * ---------------------------------------------------------------------------
 * Every article lives here as typed data, so the public journal never depends
 * on hard-coded markup. The shape already carries what an editorial admin will
 * need once a backend exists:
 *
 *   status          "draft" | "published" | "scheduled"
 *   publishedAt     ISO date shown on the article and used for ordering
 *   scheduledFor    optional ISO date for a future publication
 *   seo             editable title and meta description
 *   cover           image source plus descriptive alt text
 *   content         ordered blocks: headings, paragraphs, images, quotes, lists
 *
 * Only `status: "published"` articles are indexable and listed in the sitemap.
 * Until a CMS or API is connected, all eight articles below are drafts written
 * as samples and labelled as drafts throughout the interface.
 */

export type BlogCategorySlug =
  | "piano-learning"
  | "music-theory"
  | "music-education"
  | "practice-performance"
  | "srikeys-updates";

export type BlogCategory = {
  slug: BlogCategorySlug;
  name: string;
  description: string;
  topics: string[];
};

export const blogCategories: BlogCategory[] = [
  {
    slug: "piano-learning",
    name: "Piano Learning",
    description:
      "Beginner guidance, piano technique, practice methods and the classical repertoire.",
    topics: [
      "Beginner piano guidance",
      "Piano techniques",
      "Practice methods",
      "Classical piano learning",
    ],
  },
  {
    slug: "music-theory",
    name: "Music Theory",
    description:
      "Musical concepts, scales and chords, rhythm, harmony and reading notation.",
    topics: [
      "Understanding musical concepts",
      "Scales and chords",
      "Rhythm and harmony",
      "Reading musical notation",
    ],
  },
  {
    slug: "music-education",
    name: "Music Education",
    description:
      "Why music matters, how discipline develops and how families can support learning.",
    topics: [
      "Benefits of learning music",
      "Developing musical discipline",
      "Learning music at different ages",
      "Building confidence through music",
    ],
  },
  {
    slug: "practice-performance",
    name: "Practice & Performance",
    description:
      "Practice routines, performance preparation, stage nerves and musical expression.",
    topics: [
      "Effective practice routines",
      "Performance preparation",
      "Overcoming stage nervousness",
      "Developing musical expression",
    ],
  },
  {
    slug: "srikeys-updates",
    name: "SriKeys Updates",
    description:
      "Academy announcements, student milestones, recitals and teaching updates.",
    topics: [
      "Academy announcements",
      "Student milestones",
      "Recitals and events",
      "Teaching philosophy and updates",
    ],
  },
];

export type ArticleStatus = "draft" | "published" | "scheduled";

export type ArticleLogo = {
  src: string;
  alt: string;
  name: string;
  width: number;
  height: number;
  /** Max-height utility so each mark stays legible at its own proportions. */
  heightClass: string;
};

export type ArticleBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "image"; src: string; alt: string; caption?: string }
  | { type: "logoPair"; logos: ArticleLogo[]; caption?: string }
  | { type: "quote"; text: string; attribution?: string }
  | { type: "list"; items: string[]; ordered?: boolean };

export type Article = {
  slug: string;
  title: string;
  description: string;
  category: BlogCategorySlug;
  author: string;
  status: ArticleStatus;
  publishedAt: string;
  scheduledFor?: string;
  readMinutes: number;
  featured?: boolean;
  /** Editorial ordering for the popular rail. Not a readership metric. */
  popularRank?: number;
  cover: { src: string; alt: string };
  seo: { title: string; description: string };
  content: ArticleBlock[];
};

const editorial = "SriKeys Academy Editorial";

export const articles: Article[] = [
  {
    slug: "understanding-music-examination-boards-trinity-college-london-abrsm",
    title:
      "Understanding Music Examination Boards: Trinity College London & ABRSM",
    description:
      "How graded music examinations work, what Trinity College London and ABRSM each offer, and how SriKeys Academy prepares students for both pathways.",
    category: "music-education",
    author: editorial,
    status: "published",
    publishedAt: "2026-11-22",
    readMinutes: 9,
    cover: {
      src: "/images/exam-prep.jpg",
      alt: "Sheet music and handwritten notes beside a piano keyboard, prepared for an examination",
    },
    seo: {
      title:
        "Understanding Music Examination Boards: Trinity College London & ABRSM",
      description:
        "A clear guide to Trinity College London and ABRSM graded music examinations — what they assess, the skills they build and how to choose a pathway.",
    },
    content: [
      {
        type: "paragraph",
        text: "For most students and families, graded music examinations are the first structured milestone in music learning. They turn weekly lessons into a visible path: a syllabus to work through, a level to aim for and an outside assessment that confirms what has been learned. Two boards appear most often in that path — Trinity College London and ABRSM.",
      },
      {
        type: "paragraph",
        text: "Both are long-established international examination boards. Both offer graded exams from beginner level to Grade 8 and diplomas beyond that. They differ in emphasis, repertoire and assessment style, which is why the choice is worth understanding rather than assuming.",
      },
      {
        type: "logoPair",
        logos: [
          {
            src: "/images/trinity-college-london-logo.png",
            alt: "Trinity College London logo — the word TRINITY above the words COLLEGE LONDON",
            name: "Trinity College London",
            width: 650,
            height: 185,
            heightClass: "max-h-12",
          },
          {
            src: "/images/abrsm-logo.png",
            alt: "ABRSM logo — the letters ABRSM beneath a crown, on the board's warm red square",
            name: "ABRSM — Associated Board of the Royal Schools of Music",
            width: 960,
            height: 980,
            heightClass: "max-h-24",
          },
        ],
        caption:
          "Official logos of Trinity College London and ABRSM, reproduced for identification. Both names and logos are the trade marks of their respective boards. SriKeys Academy is an independent music school: it is not affiliated with, endorsed by, or a registered examination centre for either board.",
      },
      {
        type: "heading",
        level: 2,
        text: "What a music examination board actually does",
      },
      {
        type: "paragraph",
        text: "An examination board publishes a syllabus, sets the standard for each grade and sends an examiner to assess candidates against it. A pass is awarded as a certificate that carries meaning beyond the room it was earned in — it tells a teacher, a school or a university exactly what standard a musician has reached.",
      },
      {
        type: "list",
        items: [
          "A syllabus that lists the repertoire, technical work and supporting tests for each grade.",
          "An external examiner, so the result does not depend on the student's own teacher.",
          "A written report that names strengths and specific areas to develop.",
          "A certificate that is recognised internationally, and in the UK often carries tariff points at the higher grades.",
        ],
      },
      {
        type: "heading",
        level: 2,
        text: "About Trinity College London",
      },
      {
        type: "paragraph",
        text: "Trinity College London is an international exam board based in London, offering qualifications in music, drama, dance and English. Its music pathway runs from Initial through Grade 8, with diploma qualifications — ATCL, LTCL and FTCL — above that.",
      },
      {
        type: "paragraph",
        text: "Trinity's graded music exams are performance-led. Candidates prepare pieces from the syllabus and may also offer an own-choice piece, alongside technical work and supporting tests such as sight-reading, aural, improvisation or musical knowledge, depending on the grade and subject. The board also offers theory exams and digital assessment options, which makes it flexible for students learning outside a traditional classroom.",
      },
      {
        type: "list",
        items: [
          "Progression: Initial, Grades 1–8, then the ATCL, LTCL and FTCL diplomas.",
          "Emphasis: performance, with room for a candidate's own musical choices.",
          "Assessment: a visiting or digital examiner, with a written report for every candidate.",
          "Useful for: students who want a broad qualification suite and a performance-first route.",
        ],
      },
      {
        type: "heading",
        level: 2,
        text: "About ABRSM",
      },
      {
        type: "paragraph",
        text: "ABRSM — the Associated Board of the Royal Schools of Music — was founded in 1889 and examines in more than ninety countries. It is a music-only board, and its structure is probably the one most familiar to families: Practical Grades 1 to 8, Music Theory Grades 1 to 8, and diplomas above them.",
      },
      {
        type: "paragraph",
        text: "A Practical Grade asks for three pieces from the syllabus, scales and arpeggios, sight-reading and aural tests. Performance Grades, introduced more recently, assess a recorded programme of four pieces without the supporting tests. Theory runs as a separate graded strand, usually taken online, and the diploma levels — ARSM, DipABRSM, LRSM and FRSM — extend the pathway for advanced players.",
      },
      {
        type: "list",
        items: [
          "Progression: Grades 1–8 in Practical and Theory, then the ARSM and diploma levels.",
          "Emphasis: an even balance of repertoire, technique, reading and listening.",
          "Assessment: a visiting examiner for Practical Grades, or a recorded Performance Grade.",
          "Useful for: students who want a widely recognised, clearly specified standard at every grade.",
        ],
      },
      {
        type: "heading",
        level: 2,
        text: "Skills developed through their examinations",
      },
      {
        type: "paragraph",
        text: "The syllabus is only the surface of what an exam asks for. Preparing properly develops a set of skills that stay with a student long after the certificate is framed.",
      },
      {
        type: "list",
        items: [
          "Technique: scales, arpeggios and studies that build evenness, control and reliable fingering.",
          "Repertoire: several contrasting pieces, prepared to performance standard rather than played through once.",
          "Sight-reading: the habit of reading unfamiliar music in time, without stopping.",
          "Aural awareness: recognising intervals, cadences, rhythms and pitch relationships by ear.",
          "Musical knowledge: understanding the structure, style and context of the pieces being played.",
          "Performance discipline: starting securely, recovering from a slip and communicating to a listener.",
        ],
      },
      {
        type: "quote",
        text: "A grade is evidence of a standard reached, not the reason to reach it. The playing is the point; the certificate follows.",
        attribution: "SriKeys teaching note",
      },
      {
        type: "heading",
        level: 2,
        text: "Benefits of graded music examinations",
      },
      {
        type: "paragraph",
        text: "Exams are not the only way to learn music, and a student who never takes one can still become an excellent musician. But a graded pathway offers something lessons alone rarely provide: a deadline, an external standard and a clear answer to the question “how am I doing?”",
      },
      {
        type: "list",
        items: [
          "Structure: a syllabus removes guesswork about what to learn next.",
          "Motivation: a date in the calendar gives practice a purpose.",
          "Honest feedback: an independent examiner hears what a teacher and family may have stopped noticing.",
          "Confidence: performing for an examiner is a real performance, and it gets easier with practice.",
          "Portability: certificates are understood by schools, colleges and universities across countries.",
        ],
      },
      {
        type: "heading",
        level: 2,
        text: "Comparing the two pathways",
      },
      {
        type: "paragraph",
        text: "Neither board is harder in any absolute sense — both set a comparable standard at each grade, and examiners from either are looking for secure technique, musical playing and evidence of understanding. The differences are in shape and emphasis.",
      },
      {
        type: "list",
        items: [
          "Scope: Trinity examines music alongside drama, dance and English; ABRSM is exclusively a music board.",
          "Assessment style: Trinity's grades lean towards performance and choice; ABRSM's Practical Grades test pieces, scales, sight-reading and aural skills together.",
          "Repertoire: the syllabuses list different pieces, so one board may simply suit a student's current repertoire better.",
          "Flexibility: both offer digital or recorded options alongside in-person exams, with different rules and deadlines.",
          "Progression: Trinity moves to ATCL, LTCL and FTCL; ABRSM moves to ARSM and its diploma levels.",
        ],
      },
      {
        type: "paragraph",
        text: "In practice, the right choice is usually made with the teacher, once the student's level, repertoire and goals are clear. Switching boards between grades is possible, though it is worth planning so that scales, theory and reading keep pace with the pieces.",
      },
      {
        type: "heading",
        level: 2,
        text: "SriKeys Academy's approach to examination preparation",
      },
      {
        type: "paragraph",
        text: "At SriKeys Academy, exam preparation is built into ordinary lessons rather than bolted on a few weeks before the date. Technique, sight-reading and aural work are part of the weekly routine from the start, so that a syllabus never arrives as a separate subject to cram.",
      },
      {
        type: "list",
        items: [
          "A realistic timeline: the grade is chosen for the student, not the calendar.",
          "Repertoire that teaches: pieces are selected for what they develop, not only for what they score.",
          "Supporting skills in every lesson: scales, sight-reading and listening are practised continuously.",
          "Performance practice: run-throughs and mock exams before the real assessment, so the room feels familiar.",
          "An honest report: if a student is not ready, we say so and adjust the plan.",
        ],
      },
      {
        type: "paragraph",
        text: "SriKeys Academy is an independent music school. We are not a registered examination centre for Trinity College London or ABRSM, and we do not claim certification, endorsement or affiliation with either board. Students prepare with us and enter examinations through the boards' official centres and channels, following each board's current syllabus and entry requirements.",
      },
      {
        type: "paragraph",
        text: "If you are considering a graded pathway for your child — or for yourself — the first step is a conversation about where the student is now and what they want to be able to play a year from now. The grade follows from that, not the other way around.",
      },
    ],
  },
  {
    slug: "why-learning-piano-is-a-beautiful-lifelong-journey",
    title: "Why Learning Piano Is a Beautiful Lifelong Journey",
    description:
      "Piano is one of the few skills that can begin in childhood and keep growing for decades. Here is what makes the journey worth taking.",
    category: "piano-learning",
    author: editorial,
    status: "draft",
    publishedAt: "2026-11-18",
    readMinutes: 6,
    featured: true,
    popularRank: 1,
    cover: {
      src: "/images/classical-piano.jpg",
      alt: "A grand piano in a warm, sunlit room",
    },
    seo: {
      title: "Why Learning Piano Is a Beautiful Lifelong Journey",
      description:
        "Why piano learning rewards patience for decades — technique, listening, expression and the quiet pleasure of playing music you love.",
    },
    content: [
      {
        type: "paragraph",
        text: "Most instruments ask you to carry them. The piano waits. It is there when you are seven, curious and impatient, and it is still there when you are fifty, playing the same slow movement you loved at twenty. That patience is part of why learning piano is less a project than a relationship — one that changes as you do.",
      },
      {
        type: "heading",
        level: 2,
        text: "A skill that grows in layers",
      },
      {
        type: "paragraph",
        text: "Piano rewards the beginner quickly: a simple melody sounds complete on its own, and the hands learn to work together sooner than most people expect. But the same instrument keeps offering more. The chords you first played as shapes become sounds you can hear and choose. A piece you played correctly at ten becomes a piece you play with meaning at sixteen.",
      },
      {
        type: "quote",
        text: "Technique is not the destination. It is the set of tools that lets you say what you actually mean.",
        attribution: "SriKeys teaching note",
      },
      {
        type: "heading",
        level: 2,
        text: "What the journey looks like over the years",
      },
      {
        type: "list",
        items: [
          "The first months: posture, hand shape, reading the staff and the pleasure of a finished melody.",
          "The first years: both hands together, scales and chords, a wider repertoire and the habit of daily practice.",
          "The middle years: control of tone and dynamics, longer pieces, theory that explains what the ear already hears.",
          "Later years: interpretation, sight-reading at speed, accompaniment, improvisation and the freedom to choose your own music.",
        ],
      },
      {
        type: "image",
        src: "/images/piano-hands.jpg",
        alt: "Hands resting on the keys of a grand piano in warm afternoon light",
        caption:
          "Sample illustration for this draft article — an academy photograph will replace it after approval.",
      },
      {
        type: "heading",
        level: 2,
        text: "Starting well matters more than starting young",
      },
      {
        type: "paragraph",
        text: "Children have time on their side, but adults bring attention, patience and a reason of their own for learning. What matters in either case is a secure foundation: a teacher who corrects posture early, a practice habit that fits real life, and repertoire that is challenging without being discouraging.",
      },
      {
        type: "heading",
        level: 2,
        text: "The quiet rewards",
      },
      {
        type: "paragraph",
        text: "The benefits that last are rarely the dramatic ones. They are the ability to sit with something difficult until it becomes easy, the ear that notices a wrong note in a familiar song, and the habit of making something beautiful on an ordinary Tuesday. That is the journey — not a race to a grade, but a skill worth keeping.",
      },
      {
        type: "paragraph",
        text: "This article is a draft prepared for review. It is not yet published under the SriKeys Academy name.",
      },
    ],
  },
  {
    slug: "how-to-build-an-effective-piano-practice-routine",
    title: "How to Build an Effective Piano Practice Routine",
    description:
      "A practice routine is not about finding more hours. It is about knowing what to do in the minutes you already have.",
    category: "practice-performance",
    author: editorial,
    status: "draft",
    publishedAt: "2026-11-16",
    readMinutes: 7,
    popularRank: 2,
    cover: {
      src: "/images/piano-hands.jpg",
      alt: "Hands playing piano keys during a practice session",
    },
    seo: {
      title: "How to Build an Effective Piano Practice Routine",
      description:
        "A practical structure for piano practice — short focused sessions, problem spots, slow repetition and a simple way to track progress.",
    },
    content: [
      {
        type: "paragraph",
        text: "The most common practice problem is not laziness. It is sitting at the piano without a plan, playing a piece from the beginning, making the same mistake in the same place, and standing up forty minutes later having rehearsed the error. A routine fixes that, and it does not need to be long.",
      },
      {
        type: "heading",
        level: 2,
        text: "Start with the smallest useful session",
      },
      {
        type: "paragraph",
        text: "Fifteen focused minutes, five days a week, will move a beginner further than one long weekend session. The aim is frequency and attention, not endurance. A short session you actually complete is worth more than an ambitious one you avoid.",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "Three minutes of warm-up: a scale, an arpeggio or a simple five-finger pattern, played slowly and evenly.",
          "Ten minutes on the hardest passage: hands separately, then together, at a tempo where nothing goes wrong.",
          "Ten minutes on review material: something you can already play, kept alive and musical.",
          "Two minutes of something you enjoy, played without correction.",
        ],
      },
      {
        type: "heading",
        level: 2,
        text: "Practise the edges, not the middle",
      },
      {
        type: "paragraph",
        text: "Most students rehearse what already works because it feels pleasant. Real progress happens at the joins — the bar before a hand shift, the entry after a rest, the two notes where the fingering changes. Isolate those few seconds, repeat them slowly until they are reliable, then reconnect them to the phrase around them.",
      },
      {
        type: "image",
        src: "/images/exam-prep.jpg",
        alt: "Sheet music and handwritten practice notes beside a piano",
        caption:
          "Sample illustration for this draft article — an academy photograph will replace it after approval.",
      },
      {
        type: "heading",
        level: 2,
        text: "Slow is a speed, not a punishment",
      },
      {
        type: "paragraph",
        text: "Slow practice only helps when it is accurate. If the rhythm collapses or the fingering changes at a slower tempo, the tempo is still too fast. Use a metronome for short stretches, not the whole session, and raise the speed only after three clean repetitions.",
      },
      {
        type: "heading",
        level: 2,
        text: "Write down what you actually did",
      },
      {
        type: "paragraph",
        text: "A notebook beside the piano changes practice more than any app. Note the tempo reached, the bars that need work tomorrow, and one thing that improved. Over a month, that page becomes evidence of progress — useful on the weeks when it does not feel like progress is happening at all.",
      },
      {
        type: "quote",
        text: "Practise in a way that leaves tomorrow's session easier than today's.",
        attribution: "SriKeys teaching note",
      },
      {
        type: "paragraph",
        text: "This article is a draft prepared for review. It is not yet published under the SriKeys Academy name.",
      },
    ],
  },
  {
    slug: "understanding-the-circle-of-fifths",
    title: "Understanding the Circle of Fifths",
    description:
      "One diagram explains key signatures, chord families and why some progressions feel like coming home.",
    category: "music-theory",
    author: editorial,
    status: "draft",
    publishedAt: "2026-11-14",
    readMinutes: 8,
    popularRank: 3,
    cover: {
      src: "/images/theory-desk.jpg",
      alt: "Music theory notes and manuscript paper on a desk",
    },
    seo: {
      title: "Understanding the Circle of Fifths",
      description:
        "A clear introduction to the circle of fifths — how key signatures, sharps and flats, and common chord progressions fit together.",
    },
    content: [
      {
        type: "paragraph",
        text: "The circle of fifths looks like a diagram to memorise. It is really a map of relationships. Once it makes sense, key signatures stop being lists of sharps and flats and become places on a journey, each one a fifth away from the last.",
      },
      {
        type: "heading",
        level: 2,
        text: "What the circle actually is",
      },
      {
        type: "paragraph",
        text: "Start on C and go up a perfect fifth: G. Up another fifth: D. Keep going and you pass through A, E, B, F-sharp and C-sharp. Each step adds one sharp to the key signature. Go the other way — down a fifth from C to F, then B-flat, E-flat — and each step adds one flat.",
      },
      {
        type: "list",
        items: [
          "Sharp keys, clockwise: C, G, D, A, E, B, F-sharp, C-sharp.",
          "Flat keys, anticlockwise: C, F, B-flat, E-flat, A-flat, D-flat, G-flat.",
          "The order of sharps is F, C, G, D, A, E, B.",
          "The order of flats is the reverse: B, E, A, D, G, C, F.",
        ],
      },
      {
        type: "image",
        src: "/images/theory-desk.jpg",
        alt: "Handwritten music theory notes showing key signatures and chord charts",
        caption:
          "Sample illustration for this draft article — an academy photograph will replace it after approval.",
      },
      {
        type: "heading",
        level: 2,
        text: "The part students find most useful",
      },
      {
        type: "paragraph",
        text: "Every key has six close neighbours on the circle, and those neighbours supply the chords that sound natural beside it. For C major, the neighbours are F and G — the subdominant and dominant. That is why the progression C–F–G–C feels so settled: it is a short walk around the circle and back.",
      },
      {
        type: "paragraph",
        text: "The relative minor sits at the same point on the inner ring — A minor for C major. It shares the key signature and the same family of chords, which is why a song can slip between the two without sounding like it has changed key at all.",
      },
      {
        type: "quote",
        text: "Learn the circle as directions, not as a list. Then it becomes something you can use while playing.",
        attribution: "SriKeys teaching note",
      },
      {
        type: "heading",
        level: 2,
        text: "How to practise it",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "Play a C major scale, then a G major scale, and name the new sharp aloud.",
          "Play the I–IV–V–I chords in three neighbouring keys without looking at a chart.",
          "Take a piece you know and name its key, its dominant and its relative minor.",
          "Improvise four bars using only the chords next to your key on the circle.",
        ],
      },
      {
        type: "paragraph",
        text: "This article is a draft prepared for review. It is not yet published under the SriKeys Academy name.",
      },
    ],
  },
  {
    slug: "why-music-theory-matters-for-every-musician",
    title: "Why Music Theory Matters for Every Musician",
    description:
      "Theory is often taught as notation rules. In practice it is the language that turns listening into understanding.",
    category: "music-theory",
    author: editorial,
    status: "draft",
    publishedAt: "2026-11-12",
    readMinutes: 6,
    popularRank: 4,
    cover: {
      src: "/images/exam-prep.jpg",
      alt: "Annotated sheet music resting beside a piano keyboard",
    },
    seo: {
      title: "Why Music Theory Matters for Every Musician",
      description:
        "How music theory supports listening, memory, sight-reading and expression — and why it belongs in every lesson, not only exam preparation.",
    },
    content: [
      {
        type: "paragraph",
        text: "Ask a student what music theory is and you will usually hear about key signatures and Italian terms. Those are the vocabulary. The subject itself is closer to grammar: it explains why a phrase wants to end where it does, and why a surprising chord sounds surprising rather than wrong.",
      },
      {
        type: "heading",
        level: 2,
        text: "Theory is a listening skill",
      },
      {
        type: "paragraph",
        text: "When a student learns that a dominant chord pulls towards the tonic, they start hearing that pull in pieces they already play. The knowledge does not replace the ear; it gives the ear something to hold. A cadence becomes recognisable, a modulation becomes noticeable, and memory improves because the music has structure rather than a sequence of unrelated notes.",
      },
      {
        type: "heading",
        level: 2,
        text: "What changes when you understand the map",
      },
      {
        type: "list",
        items: [
          "Sight-reading gets faster, because chords and patterns are recognised as shapes rather than read note by note.",
          "Memorising gets safer, because you can recall the harmony and rebuild a passage instead of relying on finger memory alone.",
          "Practice gets more efficient, because you know which notes carry the phrase and which are decoration.",
          "Interpretation gets more convincing, because you can explain your choices in musical terms.",
        ],
      },
      {
        type: "quote",
        text: "Theory does not make music academic. It makes the intuitive part easier to trust.",
        attribution: "SriKeys teaching note",
      },
      {
        type: "heading",
        level: 2,
        text: "A little theory, applied often",
      },
      {
        type: "paragraph",
        text: "Theory is best learned in small amounts attached to real music. Ten minutes naming the chords of a piece you are studying is worth more than an hour of abstract exercises. The goal is not to pass a paper — it is to sit down at the instrument and understand what you are about to play.",
      },
      {
        type: "paragraph",
        text: "This article is a draft prepared for review. It is not yet published under the SriKeys Academy name.",
      },
    ],
  },
  {
    slug: "how-parents-can-support-their-childs-musical-journey",
    title: "How Parents Can Support Their Child's Musical Journey",
    description:
      "Most musical progress is built at home, in small ordinary ways. Here is what helps — and what quietly gets in the way.",
    category: "music-education",
    author: editorial,
    status: "draft",
    publishedAt: "2026-11-10",
    readMinutes: 6,
    cover: {
      src: "/images/keyboard-workspace.jpg",
      alt: "A keyboard, headphones and handwritten music on a study desk",
    },
    seo: {
      title: "How Parents Can Support Their Child's Musical Journey",
      description:
        "Practical ways parents can support piano practice at home — a predictable routine, listening, encouragement and letting the child own the progress.",
    },
    content: [
      {
        type: "paragraph",
        text: "A child's music lesson happens once a week. The rest of the learning happens at home, in whatever space the family can make for it. Parents do not need musical knowledge to help — they need a routine, a little patience and the willingness to listen.",
      },
      {
        type: "heading",
        level: 2,
        text: "Make practice easy to begin",
      },
      {
        type: "paragraph",
        text: "The hardest part of practice is usually starting. If the instrument is open and the music is on the stand, a child is far more likely to sit down for ten minutes than if everything must be assembled first. A predictable time — after a snack, before screens — removes the daily negotiation.",
      },
      {
        type: "list",
        items: [
          "Keep the piano or keyboard in a shared room rather than a closed bedroom.",
          "Leave the week's pieces open on the stand.",
          "Aim for a short session at the same time each day rather than a long one at the weekend.",
          "Let the child choose the order of what they play, even if the lesson notes suggest otherwise.",
        ],
      },
      {
        type: "image",
        src: "/images/keyboard-workspace.jpg",
        alt: "A home keyboard setup with headphones and practice notes ready for a session",
        caption:
          "Sample illustration for this draft article — an academy photograph will replace it after approval.",
      },
      {
        type: "heading",
        level: 2,
        text: "Listen more than you correct",
      },
      {
        type: "paragraph",
        text: "Children are quick to notice when a parent is auditing for mistakes. Asking to hear a piece, and then saying what you noticed rather than what was wrong, keeps the instrument associated with attention instead of assessment. Save the technical corrections for the teacher, who can hear the whole picture.",
      },
      {
        type: "heading",
        level: 2,
        text: "Expect a wobbly month",
      },
      {
        type: "paragraph",
        text: "Almost every learner hits a stretch where the pieces feel harder than they did last term and motivation dips. It is rarely a sign that the child has lost interest. It usually means the work has become more demanding. Reducing the session to ten minutes and keeping the habit alive is often enough to carry a student through.",
      },
      {
        type: "quote",
        text: "The goal at home is not a perfect practice. It is a child who still sits down at the instrument tomorrow.",
        attribution: "SriKeys teaching note",
      },
      {
        type: "paragraph",
        text: "This article is a draft prepared for review. It is not yet published under the SriKeys Academy name.",
      },
    ],
  },
  {
    slug: "understanding-the-difference-between-piano-and-keyboard",
    title: "Understanding the Difference Between Piano and Keyboard",
    description:
      "They look similar and are taught differently. A clear guide to touch, sound, size and which instrument suits which goal.",
    category: "music-education",
    author: editorial,
    status: "draft",
    publishedAt: "2026-11-08",
    readMinutes: 7,
    cover: {
      src: "/images/keyboard-workspace.jpg",
      alt: "A digital keyboard on a desk with headphones and sheet music",
    },
    seo: {
      title: "Understanding the Difference Between Piano and Keyboard",
      description:
        "Piano and keyboard compared — weighted keys, touch and tone, portability, cost and how each instrument suits different musical goals.",
    },
    content: [
      {
        type: "paragraph",
        text: "The words are often used interchangeably, which causes real confusion when a family is choosing a first instrument. Piano and keyboard share a layout of black and white keys, and then diverge in almost every other way that matters to a learner.",
      },
      {
        type: "heading",
        level: 2,
        text: "The short answer",
      },
      {
        type: "paragraph",
        text: "A piano is an acoustic instrument with weighted keys, hammers and strings, where volume depends on how you touch the key. A keyboard is a digital instrument, usually with lighter keys, built-in sounds and features such as rhythms, splits and recording. Both are legitimate instruments; they teach different things.",
      },
      {
        type: "list",
        items: [
          "Touch: piano keys resist and respond to weight; most keyboards are light and spring back.",
          "Tone: an acoustic piano's sound is shaped by the instrument and the room; a keyboard's by samples and speakers.",
          "Size and cost: an acoustic piano needs space and maintenance; a keyboard is portable and far cheaper to begin with.",
          "Repertoire: classical piano study assumes weighted touch and pedal control; keyboard work leans towards chords, arrangement and band playing.",
        ],
      },
      {
        type: "heading",
        level: 2,
        text: "Where a digital piano fits",
      },
      {
        type: "paragraph",
        text: "A digital piano is the practical middle ground. It has a full-size keyboard with weighted or semi-weighted action and a piano-like sound, so technique transfers to an acoustic instrument later. For most beginners in a flat or a small home, this is the instrument that makes daily practice realistic.",
      },
      {
        type: "image",
        src: "/images/piano-hands.jpg",
        alt: "Hands playing weighted piano keys, showing the touch used in classical technique",
        caption:
          "Sample illustration for this draft article — an academy photograph will replace it after approval.",
      },
      {
        type: "heading",
        level: 2,
        text: "When a keyboard is the right choice",
      },
      {
        type: "paragraph",
        text: "If the goal is accompaniment, songwriting, film music or playing in a group, a keyboard with a range of sounds is an advantage rather than a compromise. The important detail is key size: a full-size, touch-sensitive keyboard with at least 61 keys keeps the hand shapes consistent with piano technique.",
      },
      {
        type: "heading",
        level: 2,
        text: "Choosing without overthinking it",
      },
      {
        type: "paragraph",
        text: "Match the instrument to the music the student actually wants to make, and make sure the keys feel responsive. A teacher can advise on the specific model once the student's level and goals are clear — and a weighted digital piano will serve almost every beginner well for several years.",
      },
      {
        type: "paragraph",
        text: "This article is a draft prepared for review. It is not yet published under the SriKeys Academy name.",
      },
    ],
  },
  {
    slug: "how-to-prepare-for-your-first-piano-performance",
    title: "How to Prepare for Your First Piano Performance",
    description:
      "Preparation is more than learning the notes. A practical guide to run-throughs, nerves, and the first thirty seconds.",
    category: "practice-performance",
    author: editorial,
    status: "draft",
    publishedAt: "2026-11-06",
    readMinutes: 7,
    popularRank: 5,
    cover: {
      src: "/images/recital.jpg",
      alt: "A grand piano prepared for a recital in a warm-lit room",
    },
    seo: {
      title: "How to Prepare for Your First Piano Performance",
      description:
        "How to prepare for a first piano performance — practice run-throughs, handling stage nerves, starting securely and recovering from a slip.",
    },
    content: [
      {
        type: "paragraph",
        text: "The first performance is not really a test of the piece. It is a test of everything around the piece: starting, continuing after a mistake, and staying with the music when your hands feel different from how they feel at home.",
      },
      {
        type: "heading",
        level: 2,
        text: "Prepare the performance, not just the piece",
      },
      {
        type: "paragraph",
        text: "A piece learned in short sections can still fall apart when played from beginning to end. Once the notes are secure, rehearse the whole performance: walk to the instrument, sit, settle, begin, and continue without stopping. Do this at least once a week in the month before the event.",
      },
      {
        type: "list",
        items: [
          "Practise starting from the first note several times in a row — the opening is where nerves are loudest.",
          "Do one full run-through without stopping, even if something goes wrong.",
          "Practise restarting from two or three safe points in the piece.",
          "Play for one person before you play for a room.",
        ],
      },
      {
        type: "image",
        src: "/images/recital.jpg",
        alt: "A piano on stage with warm lighting before a student recital",
        caption:
          "Sample illustration for this draft article — an academy photograph will replace it after approval.",
      },
      {
        type: "heading",
        level: 2,
        text: "Work with nerves instead of against them",
      },
      {
        type: "paragraph",
        text: "Nerves are the body preparing for something that matters. Trying to feel calm usually makes the feeling louder. A slower, longer out-breath before you begin, and a deliberate pause with your hands on the keys, gives the body somewhere to put the energy. Most performers find the first thirty seconds are the hardest and the rest settles.",
      },
      {
        type: "heading",
        level: 2,
        text: "Decide what to do when something goes wrong",
      },
      {
        type: "paragraph",
        text: "A slip feels enormous to the performer and minor to the audience. The safest recovery is to keep the pulse going and rejoin at the next beat or the next bar. Having decided this in advance means the moment does not require a decision — only a continuation.",
      },
      {
        type: "quote",
        text: "The audience is not keeping score. They are listening to a person share something.",
        attribution: "SriKeys teaching note",
      },
      {
        type: "heading",
        level: 2,
        text: "Afterwards",
      },
      {
        type: "paragraph",
        text: "Write down two things while they are fresh: what felt steadier than expected, and what you would do differently next time. Then leave the piece alone for a few days. The point of a first performance is not a flawless result — it is evidence that you can do it at all.",
      },
      {
        type: "paragraph",
        text: "This article is a draft prepared for review. It is not yet published under the SriKeys Academy name.",
      },
    ],
  },
  {
    slug: "developing-sight-reading-skills",
    title: "Developing Sight-Reading Skills",
    description:
      "Sight-reading improves with a small daily habit, not a weekly panic. How to read in patterns and keep going.",
    category: "piano-learning",
    author: editorial,
    status: "draft",
    publishedAt: "2026-11-04",
    readMinutes: 6,
    cover: {
      src: "/images/exam-prep.jpg",
      alt: "Sheet music open on a piano with a pencil and reading glasses",
    },
    seo: {
      title: "Developing Sight-Reading Skills",
      description:
        "How to build piano sight-reading skills with daily reading, pattern recognition, slow tempos and the habit of continuing through mistakes.",
    },
    content: [
      {
        type: "paragraph",
        text: "Sight-reading is the one piano skill that improves almost entirely outside the pieces you are studying. It asks for a different kind of attention: not repetition, but recognition — seeing a shape and knowing what it will sound like before your hands arrive.",
      },
      {
        type: "heading",
        level: 2,
        text: "Read in patterns, not single notes",
      },
      {
        type: "paragraph",
        text: "Fluent readers do not identify every note. They see intervals, chords, scale fragments and repeated rhythms, and they move their hands to a position rather than to a note. Building that vocabulary is the fastest route to reading with ease.",
      },
      {
        type: "list",
        items: [
          "Before playing, scan the piece: key signature, time signature, clefs, repeats and the highest and lowest notes.",
          "Find the hand positions for the first bar and name them aloud.",
          "Look for repeated accompaniment figures, sequences and chord shapes.",
          "Keep your eyes slightly ahead of your hands, not on the note being played.",
        ],
      },
      {
        type: "heading",
        level: 2,
        text: "Slow enough to be right",
      },
      {
        type: "paragraph",
        text: "Reading practice at a tempo where you can keep going is worth more than a fast attempt that stops every bar. Choose a speed where the rhythm survives, accept wrong notes, and maintain the pulse. Accuracy improves with exposure; the habit of stopping is much harder to unlearn.",
      },
      {
        type: "image",
        src: "/images/exam-prep.jpg",
        alt: "A short sight-reading exercise marked with a pencil beside a piano",
        caption:
          "Sample illustration for this draft article — an academy photograph will replace it after approval.",
      },
      {
        type: "heading",
        level: 2,
        text: "Make it a daily habit",
      },
      {
        type: "paragraph",
        text: "Five minutes at the start of every practice session, on music you have never seen, is enough. Use short pieces, hymns, easy duets or graded sight-reading books — anything unfamiliar. The material matters less than the regularity and the rule that you do not stop.",
      },
      {
        type: "quote",
        text: "Sight-reading is not a talent you are given. It is a habit you keep.",
        attribution: "SriKeys teaching note",
      },
      {
        type: "paragraph",
        text: "This article is a draft prepared for review. It is not yet published under the SriKeys Academy name.",
      },
    ],
  },
];

/** Serialisable shape passed to the client-side journal index. */
export type ArticleSummary = {
  slug: string;
  title: string;
  description: string;
  category: BlogCategorySlug;
  categoryName: string;
  cover: { src: string; alt: string };
  dateLabel: string;
  readMinutes: number;
  status: ArticleStatus;
  featured?: boolean;
  popularRank?: number;
};

export function getCategory(slug: BlogCategorySlug): BlogCategory {
  return (
    blogCategories.find((category) => category.slug === slug) ?? blogCategories[0]
  );
}

export function formatArticleDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export function toSummary(article: Article): ArticleSummary {
  return {
    slug: article.slug,
    title: article.title,
    description: article.description,
    category: article.category,
    categoryName: getCategory(article.category).name,
    cover: article.cover,
    dateLabel: formatArticleDate(article.publishedAt),
    readMinutes: article.readMinutes,
    status: article.status,
    featured: article.featured,
    popularRank: article.popularRank,
  };
}

/** Newest first. */
export const sortedArticles = [...articles].sort((a, b) =>
  b.publishedAt.localeCompare(a.publishedAt),
);

/** Approved, publicly indexable articles only — used by the sitemap. */
export const publishedArticles = sortedArticles.filter(
  (article) => article.status === "published",
);

export function getArticle(slug: string): Article | undefined {
  return articles.find((article) => article.slug === slug);
}

export function getRelatedArticles(article: Article, limit = 3): Article[] {
  const sameCategory = sortedArticles.filter(
    (item) => item.slug !== article.slug && item.category === article.category,
  );
  const rest = sortedArticles.filter(
    (item) => item.slug !== article.slug && item.category !== article.category,
  );
  return [...sameCategory, ...rest].slice(0, limit);
}
