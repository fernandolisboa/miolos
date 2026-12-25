const { users, completions, streak } = json(
  http.get("http://localhost:3001/__local/summary").body,
);
output.contas = users;
output.partidas = completions;
output.sequencia = streak === null ? null : streak.streak;
