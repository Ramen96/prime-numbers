import Link from "next/link";
import { anchorForQuestion, DATA_FAQ_QUESTION } from "@/lib/faqAnchors";
import { pageMetadata } from "@/lib/pageMetadata";
import { AUTHOR_NAME, AUTHOR_URL, GITHUB_URL } from "@/lib/site";
import { Article } from "../components/Article";
import { KeyFigure } from "../components/KeyFigure";
import { Section } from "../components/Section";
import styles from "./about.module.scss";

export const metadata = pageMetadata({
  title: "About | Every Prime Number",
  description:
    "Why Every Prime Number exists, who built it, and answers to common questions: is it using my computer, what does ≈ mean, and why does it slow down?",
  path: "/about",
});

const FREQUENTLY_ASKED_QUESTIONS = [
  {
    question: "Does it really calculate every prime number?",
    answer: (
      <>
        It calculates every prime, in order, for as long as you keep scrolling, and nothing is
        skipped or looked up from a list. But there are infinitely many primes (Euclid proved
        it, see <Link href="/fun-facts#infinitely-many-primes">the fun facts</Link>), so
        “every” is the joke: you’ll never reach the end.
      </>
    ),
  },
  {
    question: "Is it using my computer?",
    answer: (
      <>
        Yes. Every prime you scroll or jump to is calculated in your browser, on your device;
        no server does any of that work. The one exception is the first 500 primes, which are
        worked out once when the site is built and written into the page, so the list appears
        instantly.
      </>
    ),
  },
  {
    question: DATA_FAQ_QUESTION,
    answer: (
      <>
        No. There are no analytics, trackers or accounts, and nothing you do on the page is
        sent anywhere. The site saves your favorite primes and scroll records in your browser
        so they’re there next time, along with a note that you’ve seen the notice about this.
        They stay on this device and are never sent anywhere; clearing your browser’s site
        data removes them. Like any website, the host sees the ordinary request for the page
        when you load it.
      </>
    ),
  },
  {
    question: "Why does the counter slow down as I scroll?",
    answer: (
      <>
        Because primes get rarer as numbers get bigger. Near a million, about one number in 14
        is prime; near a trillion, <KeyFigure>about one in 28</KeyFigure>. Each number also takes more work to rule
        out. So the further you go, the longer each batch of 500 primes takes, and the
        primes-per-second counter falls. The slowdown is real math, not a special effect.
      </>
    ),
  },
  {
    question: "What does the “≈” next to a number mean?",
    answer: (
      <>
        After you jump, the site doesn’t know exactly how many primes it skipped, so the
        position labels (#n) are estimates, made with the logarithmic integral. They’re very
        close: <KeyFigure>about 0.0001%</KeyFigure> off at a trillion. Scroll back down to 2 and they become exact.{" "}
        <Link href="/how-it-works#estimated-positions">More on how it estimates.</Link>
      </>
    ),
  },
  {
    question: "Is there a largest number I can jump to?",
    answer: (
      <>
        No, not in the site’s code: the jump box takes any number your browser can hold, typed
        out or written as a power, like 10^1000000. In Chrome that’s over 300 million digits. How far the list can actually go depends
        on what can be proven. To sieve near a number <em>x</em> completely, the site needs
        every prime up to √<em>x</em>; near 2⁶⁴ (about 18 quintillion) that’s <KeyFigure>203,280,221</KeyFigure> of
        them. Past a point it measures on your device, it sieves with far fewer and proves each
        remaining number with a Miller–Rabin test, which is a proof only below about 3.3 × 10²⁴.
        Past that, each prime gets an elliptic curve certificate, checked separately before
        it’s shown, so the limit is your device’s time and memory. Nothing is skipped or
        guessed.{" "}
        <Link href="/how-it-works#proving-huge-primes">More on the proofs.</Link>
      </>
    ),
  },
  {
    question: "Will it break my computer?",
    answer: (
      <>
        No. It works your processor hard while it’s calculating, on every core but one, in
        background threads, so the page stays responsive and you can stop at any time. Past
        about 75 digits it also uses your graphics chip to help with proofs, where your
        browser offers it through WebGPU (off by default in Firefox for now); a switch in the
        stats turns that off. It only computes when you scroll toward primes it doesn’t have
        yet; when you stop, it rests.
      </>
    ),
  },
  {
    question: "Why does the GPU switch say “not available here”?",
    answer: (
      <>
        Your browser either doesn’t offer WebGPU, or only offers a software version that runs
        on your processor, which would be slower than proving there directly. So the CPU does
        all the work. Every prime is still proven and checked exactly the same way; only very
        large numbers take longer, up to <KeyFigure>about 1.9 times</KeyFigure> as long on the list near 200 digits.
      </>
    ),
  },
  {
    question: "My computer has a gaming GPU. Is the site using it?",
    answer: (
      <>
        Maybe not the one you think. On Windows computers with two graphics chips, the browser is
        often given the built-in one, which still helps but is slower. To use the dedicated one,
        open Settings, System, Display, Graphics, add your browser, set it to High performance,
        and restart the browser. In Firefox the GPU is off by default for now; the switch in the
        stats turns it on.
      </>
    ),
  },
];

export default function AboutPage() {
  return (
    <Article title="About Every Prime Number">
      <p>
        It started as a deliberately absurd idea: a website that lists every prime number. An
        infinite scroll, with your own computer working out each prime on the spot, a big
        primes-per-second counter, and a little cartoon CPU that gets visibly hotter the further
        you go.
      </p>
      <p>
        Doing that properly turned into a real engineering project: a prime finder running in
        background threads, a list that scrolls forever without memory growing, position
        estimates good to a ten-thousandth of a percent, and a fight with the browser’s own
        timers just to measure the speed honestly.{" "}
        <Link href="/how-it-works">How it works</Link> explains all of it.
      </p>
      <p>
        Built by <a href={AUTHOR_URL}>{AUTHOR_NAME}</a>. The source code is on{" "}
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        .
      </p>

      <Section id="faq" title="Frequently asked questions">
        {FREQUENTLY_ASKED_QUESTIONS.map(({ question, answer }) => (
          <section key={question} className={styles.question}>
            <h3 id={anchorForQuestion(question)}>{question}</h3>
            <p>{answer}</p>
          </section>
        ))}
      </Section>

    </Article>
  );
}
