// An account that plays on the site: it wins today's Binairo and asks for a code.
const API = "http://localhost:3001";
const post = (path, body) =>
  json(
    http.post(API + path, {
      headers: {
        "Content-Type": "application/json",
        ...(output.site ? { Authorization: "Bearer " + output.site } : {}),
      },
      body: JSON.stringify(body),
    }).body,
  );

output.site = post("/session/native", {}).sessionToken;
output.email = "jogadora" + Date.now() + "@example.com";
const { date, givens } = json(http.get(API + "/daily/binairo").body);
post("/completions", {
  game: "binairo",
  date,
  grid: givens.map((cell) => cell ?? 1),
  elapsedMs: 60000,
  hintsUsed: 0,
});
post("/attach/request-code", {
  email: output.email,
  recoveryConsent: true,
  reminderConsent: false,
});
