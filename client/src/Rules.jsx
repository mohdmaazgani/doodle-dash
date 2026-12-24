const STEPS = [
  ["Get a room", "Host a game and share the invite link, or join with a code."],
  ["Ready up", "Guests press ready, then the host starts."],
  ["Draw", "On your turn, pick a word and draw it. No writing the answer."],
  ["Guess", "Type what you see. Faster guesses earn more points."],
  ["Win", "After the last round, the highest score wins."],
];

export default function Rules() {
  return (
    <section className="rules">
      <h2>How to play</h2>
      <p>
        Doodle Dash is an online drawing and guessing game for 2 to 20 players.
        Each turn, one person draws a secret word while everyone else races to
        guess it.
      </p>
      <ol>
        {STEPS.map(([t, d]) => (
          <li key={t}>
            <b>{t}.</b> {d}
          </li>
        ))}
      </ol>
      <h2>Rules</h2>
      <ul>
        <li>Spelling must match; capitals and extra spaces don’t matter.</li>
        <li>Hints reveal letters over time, if the host turns them on.</li>
        <li>The drawer earns points when others guess correctly.</li>
        <li>The host can kick; players can vote someone out.</li>
      </ul>
    </section>
  );
}
