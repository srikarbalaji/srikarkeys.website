import { Eyebrow } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";
import { FounderPortrait } from "./FounderPortrait";

const biography = [
  "Srikar Balaji is a pianist, keyboardist and the founder of SriKeys Academy. His musical journey began at the age of eight, and over the years, he has developed a strong foundation in piano, keyboard and classical music.",
  "He has successfully completed Grade 8 from Trinity College London and is currently preparing for the ATCL piano examination, continuing to refine his musicianship, technical abilities and artistic expression.",
  "A World Record holder for performing a song at the fastest speed, Srikar has also participated in several musical competitions, including BAND IT, conducted by Furtados School of Music, where he emerged as a winner.",
  "His musical journey extends beyond individual performance. Between the ages of 14 and 16, he performed with various bands, gaining valuable experience in ensemble playing, stage performance and musical collaboration. These experiences helped him develop a deeper understanding of different musical styles and the importance of working with other musicians.",
  "Alongside performing, Srikar explores music programming, arrangement and production. He works on musical arrangements for singers and has developed a strong interest in music production, combining creativity with his understanding of musical structure and expression.",
  "His early musical training began under T. Bala Krishna Sai, and he currently continues his piano studies under Saketh Ram Josyabhatla. The guidance of his teachers has played an important role in shaping his musical journey.",
  "A sincere student of music and a lifelong learner, Srikar believes that musical growth is a continuous journey built through discipline, curiosity, creativity and dedication. He believes that learning music goes beyond mastering an instrument; it involves developing musical understanding, artistic sensitivity and the confidence to express oneself.",
  "With a strong foundation in keyboard and classical music, Srikar envisions SriKeys Academy as a space where students can develop musical knowledge, technical skills, creativity and confidence.",
  "Through SriKeys Academy, he aims to create a supportive and engaging learning environment where students are encouraged to explore music, discover their individual abilities and develop a genuine appreciation for the art.",
  "For Srikar, music is not simply a skill to be mastered, but a lifelong journey of learning, expression and artistic growth.",
];

const teachingExperience = [
  "With a strong foundation in keyboard and piano, the founder brings together musical knowledge, practical performance experience and a structured approach to music education.",
  "His teaching focuses on developing students beyond simply learning notes. Each lesson encourages musical understanding, technical development, rhythm, expression, listening skills and confidence.",
  "Through SriKeys Academy, he aims to create a learning environment where students develop a genuine appreciation for music while building strong musical foundations.",
];

const founderMessage = [
  "Music is much more than learning to play an instrument. It is a lifelong journey of discipline, creativity, patience and expression.",
  "I founded SriKeys Academy with a clear vision: to provide students with meaningful musical education, strong fundamentals and an environment where every learner is encouraged to grow at their own pace.",
  "My approach to teaching goes beyond completing lessons or learning pieces. I believe in helping students understand music, appreciate its history, develop their musical abilities and discover their own artistic identity.",
  "At SriKeys Academy, every student's journey matters. My commitment is to approach each lesson with preparation, responsibility and genuine dedication to their musical growth.",
];

/** Full founder introduction for the About Us page. */
export function FounderSection() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container-page grid items-start gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Reveal>
          <FounderPortrait />
        </Reveal>

        <Reveal delay={80}>
          <div id="founder" className="scroll-mt-24">
            <Eyebrow>Founder</Eyebrow>
            <h2 className="type-h2 mt-3">Srikar Balaji</h2>
            <p className="mt-2 text-[0.9375rem] font-semibold text-brand-deep">
              Founder | Pianist | Keyboardist | Music Educator
            </p>

            <p className="type-body-lg mt-5 text-ink">{biography[0]}</p>

            {biography.slice(1).map((paragraph) => (
              <p key={paragraph} className="type-body mt-4 text-ink-muted">
                {paragraph}
              </p>
            ))}
          </div>
        </Reveal>
      </div>

      <div className="container-page mt-14 md:mt-20">
        <Reveal>
          <div
            id="teaching-experience"
            className="max-w-3xl scroll-mt-24 border-t border-line pt-10 md:pt-12"
          >
            <Eyebrow>Experience</Eyebrow>
            <h2 className="type-h3 mt-3">Teaching &amp; Performance Experience</h2>
            <p className="type-body mt-5 text-ink">
              {teachingExperience[0]}
            </p>
            {teachingExperience.slice(1).map((paragraph) => (
              <p key={paragraph} className="type-body mt-4 text-ink-muted">
                {paragraph}
              </p>
            ))}
          </div>
        </Reveal>
      </div>

      <div className="container-page mt-14 md:mt-20">
        <Reveal>
          <div
            id="founder-message"
            className="max-w-3xl scroll-mt-24 border-t border-line pt-10 md:pt-12"
          >
            <Eyebrow>In his words</Eyebrow>
            <h2 className="type-h3 mt-3">A Message from the Founder</h2>
            <blockquote className="mt-5">
              {founderMessage.map((paragraph) => (
                <p key={paragraph} className="type-body mt-4 text-ink-muted">
                  {paragraph}
                </p>
              ))}
              <footer className="mt-6 font-hand text-[1.375rem] leading-snug text-brand-deep">
                — Founder, SriKeys Academy
              </footer>
            </blockquote>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
